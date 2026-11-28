import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyRazorpaySignature } from '@/lib/payments';
import { emitRealtimeEvent } from '@/lib/realtime';
import { PaymentMethod, PaymentStatus } from '@prisma/client';

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') || '';

  if (!verifyRazorpaySignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
  }

  try {
    const event = JSON.parse(rawBody);
    if (event.event === 'order.paid') {
      const paymentEntity = event.payload?.payment?.entity;
      const orderEntity = event.payload?.order?.entity;
      const internalOrderId = orderEntity?.notes?.orderId as string | undefined;

      if (internalOrderId) {
        const order = await prisma.order.findUnique({ where: { id: internalOrderId } });
        if (order) {
          const paidAmount = (paymentEntity?.amount || 0) / 100;
          await prisma.payment.create({
            data: {
              orderId: order.id,
              branchId: order.branchId,
              amount: paidAmount,
              method: PaymentMethod.RAZORPAY,
              status: PaymentStatus.PAID,
              razorpayOrderId: orderEntity.id,
              razorpayPaymentId: paymentEntity.id,
              paidAt: new Date(),
            },
          });

          await prisma.order.update({
            where: { id: order.id },
            data: { billGenerated: true },
          });

          await emitRealtimeEvent({
            type: 'payment.captured',
            branchId: order.branchId,
            restaurantId: order.restaurantId,
            data: { orderId: order.id, razorpayPaymentId: paymentEntity.id },
          });
        }
      }
    }

    return NextResponse.json({ status: 'ok' });
  } catch (err) {
    console.error('Razorpay webhook error:', err);
    return NextResponse.json({ error: 'Webhook processing error' }, { status: 500 });
  }
}
