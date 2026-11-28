import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { SubscriptionPlan, SubscriptionStatus, UserRole } from '@prisma/client';

const PLAN_PRICING: Record<SubscriptionPlan, { setupFee: number; monthlyFee: number }> = {
  STARTER: { setupFee: 15000, monthlyFee: 1999 },
  GROWTH: { setupFee: 25000, monthlyFee: 3499 },
  BRAND: { setupFee: 49000, monthlyFee: 5999 },
};

const updateClientSchema = z.object({
  restaurantId: z.string().min(1),
  isActive: z.boolean().optional(),
  plan: z.nativeEnum(SubscriptionPlan).optional(),
  status: z.nativeEnum(SubscriptionStatus).optional(),
});

export async function GET() {
  const { error } = await requireRole([UserRole.SUPER_ADMIN]);
  if (error) return error;

  try {
    const restaurants = await prisma.restaurant.findMany({
      include: {
        subscriptions: true,
        branches: { select: { id: true, name: true } },
        _count: { select: { customers: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const activeSubs = restaurants
      .flatMap((r) => r.subscriptions)
      .filter((s) => s.status === SubscriptionStatus.ACTIVE || s.status === SubscriptionStatus.TRIAL);

    const totalMRR = activeSubs
      .filter((s) => s.status === SubscriptionStatus.ACTIVE)
      .reduce((sum, s) => sum + s.monthlyFee, 0);

    return NextResponse.json({
      metrics: {
        totalRestaurants: restaurants.length,
        activeRestaurants: restaurants.filter((r) => r.isActive).length,
        totalMRR,
        trialCount: activeSubs.filter((s) => s.status === SubscriptionStatus.TRIAL).length,
      },
      plans: PLAN_PRICING,
      restaurants,
    });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to load admin restaurants');
  }
}

export async function PATCH(req: NextRequest) {
  const { error } = await requireRole([UserRole.SUPER_ADMIN]);
  if (error) return error;

  const body = await req.json();
  const parsed = updateClientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { restaurantId, isActive, plan, status } = parsed.data;

  if (isActive !== undefined) {
    await prisma.restaurant.update({
      where: { id: restaurantId },
      data: { isActive },
    });
  }

  if (plan || status) {
    const pricing = plan ? PLAN_PRICING[plan] : undefined;
    await prisma.subscription.update({
      where: { restaurantId },
      data: {
        ...(plan ? { plan, setupFee: pricing!.setupFee, monthlyFee: pricing!.monthlyFee } : {}),
        ...(status ? { status } : {}),
      },
    });
  }

  return NextResponse.json({ success: true });
}
