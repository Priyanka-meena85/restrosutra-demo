import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { requireBranchAccess, requireRole } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { emitRealtimeEvent } from '@/lib/realtime';
import { verifySameOrigin } from '@/lib/security';
import { UserRole } from '@prisma/client';

const updateStockSchema = z.object({
  stockItemId: z.string().min(1),
  quantity: z.number().min(0),
});

export async function GET(req: NextRequest) {
  const { error, session } = await requireRole([
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.KITCHEN_STAFF,
    UserRole.SUPER_ADMIN,
  ]);
  if (error || !session) return error!;

  const branchId = req.nextUrl.searchParams.get('branchId') || session.user.branchId;
  if (!branchId) {
    return NextResponse.json({ stockItems: [] });
  }

  const { error: branchErr } = await requireBranchAccess(branchId, [
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.KITCHEN_STAFF,
    UserRole.SUPER_ADMIN,
  ]);
  if (branchErr) return branchErr;

  try {
    const stockItems = await prisma.stockItem.findMany({
      where: { branchId },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({ stockItems });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to load stock');
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  const body = await req.json();
  const parsed = updateStockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const existing = await prisma.stockItem.findUnique({
    where: { id: parsed.data.stockItemId },
    include: { menuLinks: true, branch: true },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Stock item not found' }, { status: 404 });
  }

  const { error, session } = await requireBranchAccess(existing.branchId, [
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.KITCHEN_STAFF,
    UserRole.SUPER_ADMIN,
  ]);
  if (error || !session) return error!;

  const updated = await prisma.stockItem.update({
    where: { id: existing.id },
    data: { quantity: parsed.data.quantity },
  });

  // Auto mark linked menu items unavailable if stock <= 0 (or re-enable if restocked)
  for (const link of existing.menuLinks) {
    const available = updated.quantity >= link.quantityUsed;
    await prisma.branchMenuOverride.upsert({
      where: {
        branchId_menuItemId: { branchId: existing.branchId, menuItemId: link.menuItemId },
      },
      update: { isAvailable: available },
      create: {
        branchId: existing.branchId,
        menuItemId: link.menuItemId,
        isAvailable: available,
      },
    });
  }

  if (updated.quantity < updated.minThreshold) {
    await emitRealtimeEvent({
      type: 'stock.alert',
      branchId: existing.branchId,
      restaurantId: existing.branch.restaurantId,
      data: { stockItem: updated },
    });
  }

  await logAudit({
    restaurantId: existing.branch.restaurantId,
    branchId: existing.branchId,
    userId: session.user.id,
    actorEmail: session.user.email || 'staff',
    actorRole: session.user.role,
    action: 'STOCK_UPDATED',
    entityType: 'StockItem',
    entityId: updated.id,
    metadata: { name: updated.name, oldQty: existing.quantity, newQty: updated.quantity },
  });

  return NextResponse.json({ stockItem: updated });
}
