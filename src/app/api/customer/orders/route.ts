import { NextRequest, NextResponse } from 'next/server';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { checkRateLimit } from '@/lib/security';

export async function GET(req: NextRequest) {
  const rl = checkRateLimit(req, 'customer:orders', 25, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many requests. Please wait a minute.' }, { status: 429 });
  }

  const phone = req.nextUrl.searchParams.get('phone')?.trim();
  if (!phone || phone.length < 10) {
    return NextResponse.json({ error: 'Valid 10-digit phone number is required' }, { status: 400 });
  }

  try {
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);

    const [customers, orders] = await Promise.all([
      prisma.customer.findMany({
        where: { phone: { contains: cleanPhone } },
        include: {
          restaurant: { select: { name: true, slug: true } },
        },
        take: 10,
      }),
      prisma.order.findMany({
        where: { customerPhone: { contains: cleanPhone } },
        include: {
          items: { select: { id: true, name: true, quantity: true, totalPrice: true } },
          branch: { select: { name: true, slug: true } },
          payments: { select: { status: true, method: true, amount: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
    ]);

    return NextResponse.json({
      phone: cleanPhone,
      loyaltyProfiles: customers.map((c) => ({
        id: c.id,
        name: c.name,
        restaurantName: c.restaurant.name,
        stamps: c.loyaltyStamps,
        totalVisits: c.totalVisits,
        totalSpent: c.totalSpent,
      })),
      orders: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        orderType: o.orderType,
        tableNumber: o.tableNumber,
        totalAmount: o.totalAmount,
        createdAt: o.createdAt,
        branchName: o.branch.name,
        branchSlug: o.branch.slug,
        items: o.items,
        isPaid: o.payments.some((p) => p.status === 'PAID'),
      })),
    });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to fetch customer order history');
  }
}
