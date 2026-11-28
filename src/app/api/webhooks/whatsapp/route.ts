import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { getAuthSession } from '@/lib/auth';
import { parseWhatsAppOrderText, sendWhatsAppMessage, triggerOrderAutomation } from '@/lib/automation';
import { emitRealtimeEvent } from '@/lib/realtime';
import { logAudit } from '@/lib/audit';
import { OrderStatus, OrderType } from '@prisma/client';

/**
 * Meta WhatsApp Cloud API Webhook Verification
 */
export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get('hub.mode');
  const token = req.nextUrl.searchParams.get('hub.verify_token');
  const challenge = req.nextUrl.searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(challenge || '', { status: 200 });
  }
  return NextResponse.json({ error: 'Verification failed' }, { status: 403 });
}

/**
 * Inbound WhatsApp Order (from Meta Cloud API or n8n bridge)
 * Accepts either Meta webhook payload OR direct { branchSlug, phone, customerName, message, address }
 */
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const hubSig = req.headers.get('x-hub-signature-256');
    const n8nSecret = req.headers.get('x-restrosutra-secret');
    const session = await getAuthSession();

    const appSecret = process.env.WHATSAPP_APP_SECRET;
    let verified = false;

    if (hubSig && appSecret) {
      const expected =
        'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
      try {
        verified = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(hubSig));
      } catch {
        verified = false;
      }
    } else if (n8nSecret && process.env.N8N_WEBHOOK_SECRET) {
      verified = n8nSecret === process.env.N8N_WEBHOOK_SECRET;
    } else if (session?.user) {
      verified = ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'].includes(session.user.role);
    } else if (process.env.NODE_ENV !== 'production' && !appSecret) {
      verified = true; // Allow local dev webhook testing when WHATSAPP_APP_SECRET is unset
    }

    if (!verified) {
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
    }

    const body = JSON.parse(rawBody);

    // Extract message from Meta payload or n8n simplified payload
    let fromPhone = body.phone as string | undefined;
    let customerName = (body.customerName as string | undefined) || 'WhatsApp Guest';
    let text = body.message as string | undefined;
    const branchSlug = (body.branchSlug as string | undefined) || 'purani-branch';
    const deliveryAddress = body.address as string | undefined;

    if (body.entry?.[0]?.changes?.[0]?.value?.messages?.[0]) {
      const msg = body.entry[0].changes[0].value.messages[0];
      fromPhone = msg.from;
      text = msg.text?.body || '';
      customerName = body.entry[0].changes[0].value.contacts?.[0]?.profile?.name || 'WhatsApp Guest';
    }

    if (!text) {
      return NextResponse.json({ error: 'Message text is required' }, { status: 400 });
    }

    const targetBranch = await prisma.branch.findUnique({ where: { slug: branchSlug } });
    if (!targetBranch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    const parsed = await parseWhatsAppOrderText(targetBranch.id, text);
    if (!parsed || parsed.matchedItems.length === 0) {
      if (fromPhone) {
        await sendWhatsAppMessage(
          fromPhone,
          'Namaste! Kripya aise order bhejein: "2 Chicken Biryani, 1 Raita, Delivery"'
        );
      }
      return NextResponse.json({ error: 'No matching menu items found in message' }, { status: 400 });
    }

    const subtotal = parsed.matchedItems.reduce((s, i) => s + i.totalPrice, 0);
    const gstAmount = Math.round(subtotal * 0.05 * 100) / 100;
    const totalAmount = Math.round((subtotal + gstAmount) * 100) / 100;

    const lastOrder = await prisma.order.findFirst({
      where: { restaurantId: targetBranch.restaurantId },
      orderBy: { orderNumber: 'desc' },
      select: { orderNumber: true },
    });
    const nextOrderNumber = Math.max(1042, (lastOrder?.orderNumber ?? 1041) + 1);

    const order = await prisma.order.create({
      data: {
        orderNumber: nextOrderNumber,
        restaurantId: targetBranch.restaurantId,
        branchId: targetBranch.id,
        orderType: parsed.orderType as OrderType,
        status: OrderStatus.PLACED,
        subtotal,
        gstAmount,
        totalAmount,
        customerName,
        customerPhone: fromPhone || null,
        deliveryAddress: deliveryAddress || (parsed.orderType === 'DELIVERY' ? 'WhatsApp Delivery Address' : null),
        notes: `WhatsApp Order: "${text}"`,
        items: {
          create: parsed.matchedItems,
        },
      },
      include: { items: true },
    });

    await emitRealtimeEvent({
      type: 'order.created',
      branchId: targetBranch.id,
      restaurantId: targetBranch.restaurantId,
      data: { order },
    });

    triggerOrderAutomation({
      orderId: order.id,
      orderNumber: order.orderNumber,
      restaurantId: targetBranch.restaurantId,
      branchId: targetBranch.id,
      branchName: targetBranch.name,
      orderType: order.orderType,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      totalAmount: order.totalAmount,
      items: order.items.map((i) => ({ name: i.name, quantity: i.quantity, totalPrice: i.totalPrice })),
      createdAt: order.createdAt.toISOString(),
    }).catch(() => {});

    if (fromPhone) {
      await sendWhatsAppMessage(
        fromPhone,
        `Shukriya ${customerName}! Aapka Order #${order.orderNumber} (Rs ${order.totalAmount}) confirm ho gaya hai aur kitchen me bhej diya gaya hai.`
      );
    }

    await logAudit({
      restaurantId: targetBranch.restaurantId,
      branchId: targetBranch.id,
      actorEmail: fromPhone || 'whatsapp@restrosutra',
      actorRole: 'WHATSAPP_BOT',
      action: 'WHATSAPP_ORDER_PLACED',
      entityType: 'Order',
      entityId: order.id,
      metadata: { orderNumber: order.orderNumber, rawText: text },
    });

    return NextResponse.json({ success: true, order }, { status: 201 });
  } catch (err) {
    console.error('WhatsApp webhook error:', err);
    return NextResponse.json({ error: 'Failed to process WhatsApp order' }, { status: 500 });
  }
}
