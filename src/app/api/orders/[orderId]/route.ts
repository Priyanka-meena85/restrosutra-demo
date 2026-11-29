import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireBranchAccess } from '@/lib/auth';
import { emitRealtimeEvent } from '@/lib/realtime';
import { logAudit } from '@/lib/audit';
import { getClientIp } from '@/lib/security';
import { OrderStatus, TableStatus, UserRole } from '@prisma/client';

const updateOrderSchema = z.object({
  status: z.nativeEnum(OrderStatus).optional(),
  generateBill: z.boolean().optional(),
  tableNumber: z.number().int().min(1).max(200).optional(),
  feedbackResolved: z.boolean().optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await context.params;
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      orderNumber: true,
      branchId: true,
      status: true,
      orderType: true,
      tableNumber: true,
      subtotal: true,
      gstAmount: true,
      totalAmount: true,
      billGenerated: true,
      billNumber: true,
      tasteRating: true,
      serviceRating: true,
      feedbackComment: true,
      createdAt: true,
      items: {
        select: { id: true, name: true, quantity: true, totalPrice: true },
      },
      branch: { select: { id: true, name: true, slug: true, googleReviewUrl: true } },
    },
  });

  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  return NextResponse.json({ order });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await context.params;
    const existing = await prisma.order.findUnique({ where: { id: orderId } });
    if (!existing) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const { error, session } = await requireBranchAccess(existing.branchId, [
      UserRole.SUPER_ADMIN,
      UserRole.OWNER,
      UserRole.BRANCH_MANAGER,
      UserRole.KITCHEN_STAFF,
      UserRole.WAITER,
    ]);
    if (error || !session) return error!;

    const body = await req.json();
    const parsed = updateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { status, generateBill, tableNumber, feedbackResolved } = parsed.data;

    // Leakage control: No order can be COMPLETED without bill generation
    if (status === OrderStatus.COMPLETED && !existing.billGenerated && !generateBill) {
      return NextResponse.json(
        { error: 'Leakage Control: Cannot complete order without generating a bill first.' },
        { status: 400 }
      );
    }

    const now = new Date();
    const updateData: Record<string, unknown> = {};

    if (typeof feedbackResolved === 'boolean') {
      updateData.feedbackResolved = feedbackResolved;
    }

    if (tableNumber && tableNumber !== existing.tableNumber) {
      updateData.tableNumber = tableNumber;
      if (existing.tableId) {
        await prisma.table
          .update({ where: { id: existing.tableId }, data: { status: TableStatus.FREE } })
          .catch(() => {});
      }
      const targetTable = await prisma.table.findUnique({
        where: { branchId_tableNumber: { branchId: existing.branchId, tableNumber } },
      });
      if (targetTable) {
        updateData.tableId = targetTable.id;
        await prisma.table.update({
          where: { id: targetTable.id },
          data: { status: TableStatus.OCCUPIED },
        });
      } else {
        updateData.tableId = null;
      }
    }

    if (generateBill && !existing.billGenerated) {
      updateData.billGenerated = true;
      updateData.billNumber = `INV-${existing.orderNumber}-${Date.now().toString().slice(-4)}`;
    }

    if (status) {
      updateData.status = status;
      if (status === OrderStatus.ACCEPTED) updateData.acceptedAt = now;
      if (status === OrderStatus.PREPARING) updateData.preparingAt = now;
      if (status === OrderStatus.READY) updateData.readyAt = now;
      if (status === OrderStatus.COMPLETED) {
        updateData.completedAt = now;
        if (existing.tableId) {
          await prisma.table.update({
            where: { id: existing.tableId },
            data: { status: TableStatus.FREE },
          });
        }
      }
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: updateData,
      include: { items: true, payments: true },
    });

    await emitRealtimeEvent({
      type: 'order.updated',
      branchId: updated.branchId,
      restaurantId: updated.restaurantId,
      data: { order: updated },
    });

    await logAudit({
      restaurantId: updated.restaurantId,
      branchId: updated.branchId,
      userId: session.user.id,
      actorEmail: session.user.email || 'staff',
      actorRole: session.user.role,
      action: status ? `ORDER_${status}` : 'BILL_GENERATED',
      entityType: 'Order',
      entityId: updated.id,
      metadata: { orderNumber: updated.orderNumber, billNumber: updated.billNumber },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error('PATCH /api/orders/[orderId] error:', err);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}
