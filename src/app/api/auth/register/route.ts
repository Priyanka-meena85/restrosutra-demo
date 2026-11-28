import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, sanitizeText } from '@/lib/security';
import { SubscriptionPlan, SubscriptionStatus, UserRole } from '@prisma/client';

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  restaurantName: z.string().min(2).max(100),
  branchName: z.string().min(2).max(100).default('Main Branch'),
  city: z.string().min(2).max(60).default('Bengaluru'),
  phone: z.string().min(8).max(20).optional(),
});

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, 'auth:register', 10, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const slugBase = sanitizeText(parsed.data.restaurantName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const uniqueSuffix = Math.floor(100 + Math.random() * 900);
    const restSlug = `${slugBase}-${uniqueSuffix}`;
    const branchSlug = `${slugBase}-main-${uniqueSuffix}`;

    const result = await prisma.$transaction(async (tx) => {
      const restaurant = await tx.restaurant.create({
        data: {
          name: sanitizeText(parsed.data.restaurantName),
          slug: restSlug,
          ownerEmail: email,
          ownerPhone: parsed.data.phone,
        },
      });

      const branch = await tx.branch.create({
        data: {
          restaurantId: restaurant.id,
          name: sanitizeText(parsed.data.branchName),
          slug: branchSlug,
          address: `${sanitizeText(parsed.data.city)}, India`,
          city: sanitizeText(parsed.data.city),
          phone: parsed.data.phone,
        },
      });

      const user = await tx.user.create({
        data: {
          name: sanitizeText(parsed.data.name),
          email,
          phone: parsed.data.phone,
          passwordHash,
          role: UserRole.OWNER,
          restaurantId: restaurant.id,
          branchId: branch.id,
        },
      });

      await tx.subscription.create({
        data: {
          restaurantId: restaurant.id,
          plan: SubscriptionPlan.STARTER,
          status: SubscriptionStatus.TRIAL,
          setupFee: 15000,
          monthlyFee: 1999,
          trialEndsAt: new Date(Date.now() + 14 * 86400000),
        },
      });

      await tx.menu.create({
        data: {
          restaurantId: restaurant.id,
          name: `${restaurant.name} Master Menu`,
          isActive: true,
        },
      });

      return { user, restaurant, branch };
    });

    return NextResponse.json(
      {
        success: true,
        userId: result.user.id,
        restaurantSlug: result.restaurant.slug,
        branchSlug: result.branch.slug,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Register error:', err);
    return NextResponse.json({ error: 'Registration failed' }, { status: 500 });
  }
}
