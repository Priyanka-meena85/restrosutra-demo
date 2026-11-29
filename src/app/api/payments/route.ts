import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { generateUpiQrDataUrl, getRazorpayClient } from '@/lib/payments';
import { emitRealtimeEvent } from '@/lib/realtime';
import { logAudit } from '@/lib/audit';
import { checkRateLimit, getClientIp, verifySameOrigin } from '@/lib/security';
import { PaymentMethod, PaymentStatus, TableStatus } from '@prisma/client';

const paymentRequestSchema = z.object({
  orderId: z.string().min(1),
  splits: z
    .array(
      z.object({
        amount: z.number().positive(),
        method: z.nativeEnum(PaymentMethod),
        upiRef: z.string().optional(),
      })
    )
    .min(1),
  action: z.enum(['INITIATE', 'CONFIRM']).default('CONFIRM'),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  const rl = checkRateLimit(req, 'payments:create', 20, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many payment requests' }, { status: 429 });
  }
  try {
    const body = await req.json();
    const parsed = paymentRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { orderId, splits, action } = parsed.data;
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        branch: { include: { restaurant: true } },
        payments: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const billNumber = order.billNumber || `INV-${order.orderNumber}-${Date.now().toString().slice(-4)}`;

    // If initiating UPI/Razorpay QR payment
    if (action === 'INITIATE') {
      const firstUpiSplit = splits.find((s) => s.method === PaymentMethod.UPI || s.method === PaymentMethod.RAZORPAY);
      const targetAmount = firstUpiSplit ? firstUpiSplit.amount : order.totalAmount;

      const upiId = order.branch.upiId || 'restrosutra@okicici';
      const { upiUri, qrDataUrl } = await generateUpiQrDataUrl({
        upiId,
        payeeName: `${order.branch.restaurant.name} - ${order.branch.name}`,
        amount: targetAmount,
        transactionRef: billNumber,
      });

      const mode = (order.branch.restaurant.razorpayMode === 'live' ? 'live' : 'test') as 'test' | 'live';
      const rzp = getRazorpayClient(mode);
      let razorpayOrderId = `order_mock_${Date.now()}`;

      if (!rzp.isMock) {
        const rzpOrder = await rzp.client.orders.create({
          amount: Math.round(targetAmount * 100),
          currency: 'INR',
          receipt: billNumber,
          notes: { orderId: order.id, branchId: order.branchId },
        });
        razorpayOrderId = rzpOrder.id;
      }

      await prisma.order.update({
        where: { id: order.id },
        data: { billGenerated: true, billNumber },
      });

      return NextResponse.json({
        billNumber,
        upiUri,
        qrDataUrl,
        razorpayOrderId,
        razorpayKeyId: rzp.keyId,
        mode: rzp.mode,
      });
    }

    // Confirm split payments
    const splitTotal = splits.length;
    const createdPayments = await prisma.$transaction(async (tx) => {
      const results = [];
      let cashAdded = 0;

      for (let i = 0; i < splits.length; i++) {
        const s = splits[i];
        const p = await tx.payment.create({
          data: {
            orderId: order.id,
            branchId: order.branchId,
            amount: s.amount,
            method: s.method,
            status: PaymentStatus.PAID,
            splitIndex: i + 1,
            splitTotal,
            upiRef: s.upiRef || null,
            paidAt: new Date(),
          },
        });
        results.push(p);
        if (s.method === PaymentMethod.CASH) {
          cashAdded += s.amount;
        }
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          billGenerated: true,
          billNumber,
        },
      });

      if (cashAdded > 0) {
        await tx.branch.update({
          where: { id: order.branchId },
          data: { cashDrawer: { increment: cashAdded } },
        });
      }

      if (order.tableId) {
        await tx.table.update({
          where: { id: order.tableId },
          data: { status: TableStatus.BILL_PENDING },
        });
      }

      if (order.customerId) {
        await tx.customer.update({
          where: { id: order.customerId },
          data: { loyaltyStamps: { increment: 1 } },
        });
      }

      return results;
    });

    await emitRealtimeEvent({
      type: 'payment.captured',
      branchId: order.branchId,
      restaurantId: order.restaurantId,
      data: { orderId: order.id, billNumber, payments: createdPayments },
    });

    await logAudit({
      restaurantId: order.restaurantId,
      branchId: order.branchId,
      actorEmail: order.customerPhone || 'pos@restrosutra',
      actorRole: 'PAYMENT',
      action: 'PAYMENT_CAPTURED',
      entityType: 'Order',
      entityId: order.id,
      metadata: { billNumber, splits },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      success: true,
      billNumber,
      payments: createdPayments,
    });
  } catch (err) {
    console.error('POST /api/payments error:', err);
    return NextResponse.json({ error: 'Payment processing failed' }, { status: 500 });
  }
}
