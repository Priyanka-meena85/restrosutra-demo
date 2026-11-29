import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'crypto';
import QRCode from 'qrcode';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { sanitizeText } from '@/lib/security';
import { getPublicOrigin } from '@/lib/url';
import { UserRole } from '@prisma/client';

const createBranchSchema = z.object({
  name: z.string().min(2).max(80),
  address: z.string().min(5).max(200),
  city: z.string().min(2).max(60).default('Bengaluru'),
  gstNumber: z.string().max(30).optional(),
  upiId: z.string().max(80).optional(),
  cloneFromBranchId: z.string().optional(),
  tableCount: z.number().int().min(1).max(30).default(6),
});

export async function GET() {
  const { error, session } = await requireRole([
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
  ]);
  if (error || !session) return error!;

  try {
    const branches = await prisma.branch.findMany({
      where:
        session.user.role === UserRole.OWNER
          ? { restaurantId: session.user.restaurantId! }
          : session.user.role === UserRole.BRANCH_MANAGER
          ? { id: session.user.branchId! }
          : {},
      include: {
        tables: { include: { qrCode: true }, orderBy: { tableNumber: 'asc' } },
      },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({ branches });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to load branches');
  }
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireRole([UserRole.OWNER, UserRole.SUPER_ADMIN]);
  if (error || !session) return error!;

  try {
    const body = await req.json();
    const parsed = createBranchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const restaurantId = session.user.restaurantId;
    if (!restaurantId) {
      return NextResponse.json({ error: 'Restaurant not found for user' }, { status: 400 });
    }

    const slugBase = sanitizeText(parsed.data.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const slug = `${slugBase}-${Math.floor(100 + Math.random() * 900)}`;
    const appUrl = getPublicOrigin(req);

    const newBranch = await prisma.branch.create({
      data: {
        restaurantId,
        name: sanitizeText(parsed.data.name),
        slug,
        address: sanitizeText(parsed.data.address),
        city: sanitizeText(parsed.data.city),
        gstNumber: parsed.data.gstNumber || null,
        upiId: parsed.data.upiId || null,
      },
    });

    // Clone menu overrides & stock template if requested
    if (parsed.data.cloneFromBranchId) {
      const sourceOverrides = await prisma.branchMenuOverride.findMany({
        where: { branchId: parsed.data.cloneFromBranchId },
      });
      if (sourceOverrides.length > 0) {
        await prisma.branchMenuOverride.createMany({
          data: sourceOverrides.map((o) => ({
            branchId: newBranch.id,
            menuItemId: o.menuItemId,
            price: o.price,
            isAvailable: o.isAvailable,
          })),
        });
      }
      const sourceStock = await prisma.stockItem.findMany({
        where: { branchId: parsed.data.cloneFromBranchId },
      });
      if (sourceStock.length > 0) {
        await prisma.stockItem.createMany({
          data: sourceStock.map((s) => ({
            branchId: newBranch.id,
            name: s.name,
            unit: s.unit,
            quantity: s.minThreshold * 3,
            minThreshold: s.minThreshold,
          })),
        });
      }
    }

    // Generate tables & scannable QR codes
    for (let num = 1; num <= parsed.data.tableCount; num++) {
      const table = await prisma.table.create({
        data: { branchId: newBranch.id, tableNumber: num, capacity: 4 },
      });
      const token = crypto.createHash('sha256').update(`${newBranch.id}-${num}-restrosutra`).digest('hex').slice(0, 16);
      const targetUrl = `${appUrl}/menu/${newBranch.slug}/${num}?token=${token}`;
      const qrDataUrl = await QRCode.toDataURL(targetUrl, {
        width: 320,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#14110E', light: '#FFF9ED' },
      });
      await prisma.qrCode.create({
        data: { branchId: newBranch.id, tableId: table.id, token, targetUrl, qrDataUrl },
      });
    }

    await logAudit({
      restaurantId,
      branchId: newBranch.id,
      userId: session.user.id,
      actorEmail: session.user.email || 'owner',
      actorRole: session.user.role,
      action: 'BRANCH_CREATED',
      entityType: 'Branch',
      entityId: newBranch.id,
      metadata: { clonedFrom: parsed.data.cloneFromBranchId || null },
    });

    return NextResponse.json({ branch: newBranch }, { status: 201 });
  } catch (err) {
    console.error('POST /api/branches error:', err);
    return NextResponse.json({ error: 'Failed to create branch' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const { error, session } = await requireRole([UserRole.OWNER, UserRole.SUPER_ADMIN]);
  if (error || !session) return error!;

  const body = await req.json();
  const razorpayMode = body?.razorpayMode === 'live' ? 'live' : 'test';

  if (!session.user.restaurantId) {
    return NextResponse.json({ error: 'No restaurant' }, { status: 400 });
  }

  const updated = await prisma.restaurant.update({
    where: { id: session.user.restaurantId },
    data: { razorpayMode },
  });

  return NextResponse.json({ razorpayMode: updated.razorpayMode });
}
