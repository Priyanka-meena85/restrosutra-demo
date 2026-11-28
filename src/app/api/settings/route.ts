import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'crypto';
import QRCode from 'qrcode';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { requireBranchAccess, requireRole } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { sanitizeText } from '@/lib/security';
import { UserRole } from '@prisma/client';

const updateBranchSettingsSchema = z.object({
  branchId: z.string().min(1),
  gstNumber: z.string().max(30).optional().nullable(),
  upiId: z.string().max(80).optional().nullable(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  geoRadiusM: z.number().int().min(20).max(5000).optional(),
  addTableNumber: z.number().int().min(1).max(200).optional(),
});

export async function GET() {
  const { error, session } = await requireRole([
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.SUPER_ADMIN,
  ]);
  if (error || !session) return error!;

  const where =
    session.user.role === UserRole.OWNER
      ? { restaurantId: session.user.restaurantId! }
      : session.user.role === UserRole.BRANCH_MANAGER
      ? { id: session.user.branchId! }
      : {};

  try {
    const branches = await prisma.branch.findMany({
      where,
      include: {
        tables: { include: { qrCode: true }, orderBy: { tableNumber: 'asc' } },
      },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({ branches });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to load settings');
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = updateBranchSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { branchId, gstNumber, upiId, latitude, longitude, geoRadiusM, addTableNumber } =
      parsed.data;

    const { error, session } = await requireBranchAccess(branchId, [
      UserRole.OWNER,
      UserRole.BRANCH_MANAGER,
      UserRole.SUPER_ADMIN,
    ]);
    if (error || !session) return error!;

    const branch = await prisma.branch.update({
      where: { id: branchId },
      data: {
        ...(gstNumber !== undefined ? { gstNumber: gstNumber ? sanitizeText(gstNumber) : null } : {}),
        ...(upiId !== undefined ? { upiId: upiId ? sanitizeText(upiId) : null } : {}),
        ...(latitude !== undefined ? { latitude } : {}),
        ...(longitude !== undefined ? { longitude } : {}),
        ...(geoRadiusM !== undefined ? { geoRadiusM } : {}),
      },
    });

    if (addTableNumber) {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const existingTable = await prisma.table.findUnique({
        where: { branchId_tableNumber: { branchId, tableNumber: addTableNumber } },
      });
      if (!existingTable) {
        const table = await prisma.table.create({
          data: { branchId, tableNumber: addTableNumber, capacity: 4 },
        });
        const token = crypto
          .createHash('sha256')
          .update(`${branchId}-${addTableNumber}-restrosutra`)
          .digest('hex')
          .slice(0, 16);
        const targetUrl = `${appUrl}/menu/${branch.slug}/${addTableNumber}?token=${token}`;
        const qrDataUrl = await QRCode.toDataURL(targetUrl, { width: 320, margin: 2 });
        await prisma.qrCode.create({
          data: { branchId, tableId: table.id, token, targetUrl, qrDataUrl },
        });
      }
    }

    await logAudit({
      restaurantId: branch.restaurantId,
      branchId: branch.id,
      userId: session.user.id,
      actorEmail: session.user.email || 'owner',
      actorRole: session.user.role,
      action: 'BRANCH_SETTINGS_UPDATED',
      entityType: 'Branch',
      entityId: branch.id,
      metadata: parsed.data,
    });

    return NextResponse.json({ branch });
  } catch (err) {
    console.error('PATCH /api/settings error:', err);
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
  }
}
