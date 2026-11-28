import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { requireBranchAccess, requireRole } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { isSafeExternalUrl, sanitizeText, verifySameOrigin } from '@/lib/security';
import { UserRole } from '@prisma/client';

const overrideSchema = z.object({
  branchId: z.string().min(1),
  menuItemId: z.string().min(1),
  price: z.number().positive().optional().nullable(),
  isAvailable: z.boolean().optional().nullable(),
});

const createDishSchema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().max(300).optional(),
  category: z.string().min(2).max(50),
  price: z.number().positive(),
  isVeg: z.boolean().default(true),
  imageUrl: z.string().url().optional(),
  branchIds: z.array(z.string()).optional(),
});

export async function GET() {
  const { error, session } = await requireRole([
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.SUPER_ADMIN,
  ]);
  if (error || !session) return error!;

  const restaurantId = session.user.restaurantId;
  if (!restaurantId) return NextResponse.json({ items: [], overrides: [] });

  try {
    const menus = await prisma.menu.findMany({
      where: { restaurantId },
      include: { items: { include: { customizations: true, branchOverride: true } } },
    });

    return NextResponse.json({
      items: menus.flatMap((m) => m.items),
    });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to load menu items');
  }
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  const { error, session } = await requireRole([UserRole.OWNER, UserRole.SUPER_ADMIN]);
  if (error || !session) return error!;

  const body = await req.json();
  const parsed = createDishSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  if (parsed.data.imageUrl && !isSafeExternalUrl(parsed.data.imageUrl)) {
    return NextResponse.json({ error: 'Unsafe or invalid image URL' }, { status: 400 });
  }

  const restaurantId = session.user.restaurantId;
  if (!restaurantId) return NextResponse.json({ error: 'No restaurant' }, { status: 400 });

  let menu = await prisma.menu.findFirst({ where: { restaurantId, isActive: true } });
  if (!menu) {
    menu = await prisma.menu.create({ data: { restaurantId, name: 'Master Menu' } });
  }

  const item = await prisma.menuItem.create({
    data: {
      menuId: menu.id,
      name: sanitizeText(parsed.data.name),
      description: parsed.data.description ? sanitizeText(parsed.data.description) : null,
      category: sanitizeText(parsed.data.category),
      price: parsed.data.price,
      isVeg: parsed.data.isVeg,
      imageUrl: parsed.data.imageUrl || null,
    },
  });

  // Push to selected branches (or all)
  if (parsed.data.branchIds && parsed.data.branchIds.length > 0) {
    await prisma.branchMenuOverride.createMany({
      data: parsed.data.branchIds.map((branchId) => ({
        branchId,
        menuItemId: item.id,
        price: item.price,
        isAvailable: true,
      })),
    });
  }

  await logAudit({
    restaurantId,
    userId: session.user.id,
    actorEmail: session.user.email || 'owner',
    actorRole: session.user.role,
    action: 'MENU_ITEM_CREATED',
    entityType: 'MenuItem',
    entityId: item.id,
    metadata: { name: item.name, price: item.price },
  });

  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const body = await req.json();
  const parsed = overrideSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { error, session } = await requireBranchAccess(parsed.data.branchId, [
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.SUPER_ADMIN,
  ]);
  if (error || !session) return error!;

  const override = await prisma.branchMenuOverride.upsert({
    where: {
      branchId_menuItemId: {
        branchId: parsed.data.branchId,
        menuItemId: parsed.data.menuItemId,
      },
    },
    update: {
      ...(parsed.data.price !== undefined ? { price: parsed.data.price } : {}),
      ...(parsed.data.isAvailable !== undefined ? { isAvailable: parsed.data.isAvailable } : {}),
    },
    create: {
      branchId: parsed.data.branchId,
      menuItemId: parsed.data.menuItemId,
      price: parsed.data.price ?? null,
      isAvailable: parsed.data.isAvailable ?? true,
    },
  });

  await logAudit({
    restaurantId: session.user.restaurantId,
    branchId: parsed.data.branchId,
    userId: session.user.id,
    actorEmail: session.user.email || 'owner',
    actorRole: session.user.role,
    action: 'MENU_BRANCH_OVERRIDE',
    entityType: 'BranchMenuOverride',
    entityId: override.id,
    metadata: parsed.data,
  });

  return NextResponse.json({ override });
}
