import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'crypto';
import QRCode from 'qrcode';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { requireBranchAccess, requireRole } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { sanitizeText } from '@/lib/security';
import { getPublicOrigin } from '@/lib/url';
import { UserRole } from '@prisma/client';

const updateBranchSettingsSchema = z.object({
  branchId: z.string().min(1),
  gstNumber: z.string().max(30).optional().nullable(),
  upiId: z.string().max(80).optional().nullable(),
  googleReviewUrl: z.string().max(300).optional().nullable(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  geoRadiusM: z.number().int().min(20).max(5000).optional(),
  addTableNumber: z.number().int().min(1).max(200).optional(),
  regenerateQrs: z.boolean().optional(),
});

function makeTableToken(branchId: string, tableNumber: number): string {
  return crypto
    .createHash('sha256')
    .update(`${branchId}-${tableNumber}-restrosutra`)
    .digest('hex')
    .slice(0, 16);
}

async function buildTableQr(appUrl: string, branchSlug: string, branchId: string, tableNumber: number) {
  const token = makeTableToken(branchId, tableNumber);
  const targetUrl = `${appUrl}/menu/${branchSlug}/${tableNumber}?token=${token}`;
  const qrDataUrl = await QRCode.toDataURL(targetUrl, {
    width: 320,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#14110E', light: '#FFF9ED' },
  });
  return { token, targetUrl, qrDataUrl };
}

export async function GET(req: NextRequest) {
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
    const appUrl = getPublicOrigin(req);
    const isLiveOrigin = !appUrl.includes('localhost') && !appUrl.includes('127.0.0.1');

    const branches = await prisma.branch.findMany({
      where,
      include: {
        tables: { include: { qrCode: true }, orderBy: { tableNumber: 'asc' } },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Auto-heal stale localhost QR URLs or missing QR images
    for (const branch of branches) {
      for (const table of branch.tables) {
        const needsHeal =
          !table.qrCode ||
          !table.qrCode.qrDataUrl ||
          (isLiveOrigin && table.qrCode.targetUrl.includes('localhost'));
        if (!needsHeal) continue;

        const { token, targetUrl, qrDataUrl } = await buildTableQr(
          appUrl,
          branch.slug,
          branch.id,
          table.tableNumber
        );
        if (table.qrCode) {
          table.qrCode = await prisma.qrCode.update({
            where: { id: table.qrCode.id },
            data: { targetUrl, qrDataUrl },
          });
        } else {
          table.qrCode = await prisma.qrCode.create({
            data: { branchId: branch.id, tableId: table.id, token, targetUrl, qrDataUrl },
          });
        }
      }
    }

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

    const { branchId, gstNumber, upiId, googleReviewUrl, latitude, longitude, geoRadiusM, addTableNumber, regenerateQrs } =
      parsed.data;

    const { error, session } = await requireBranchAccess(branchId, [
      UserRole.OWNER,
      UserRole.BRANCH_MANAGER,
      UserRole.SUPER_ADMIN,
    ]);
    if (error || !session) return error!;

    const cleanGoogleUrl = googleReviewUrl ? googleReviewUrl.trim() : null;

    const branch = await prisma.branch.update({
      where: { id: branchId },
      data: {
        ...(gstNumber !== undefined ? { gstNumber: gstNumber ? sanitizeText(gstNumber) : null } : {}),
        ...(upiId !== undefined ? { upiId: upiId ? sanitizeText(upiId) : null } : {}),
        ...(googleReviewUrl !== undefined ? { googleReviewUrl: cleanGoogleUrl } : {}),
        ...(latitude !== undefined ? { latitude } : {}),
        ...(longitude !== undefined ? { longitude } : {}),
        ...(geoRadiusM !== undefined ? { geoRadiusM } : {}),
      },
    });

    const appUrl = getPublicOrigin(req);

    if (addTableNumber) {
      const existingTable = await prisma.table.findUnique({
        where: { branchId_tableNumber: { branchId, tableNumber: addTableNumber } },
      });
      if (!existingTable) {
        const table = await prisma.table.create({
          data: { branchId, tableNumber: addTableNumber, capacity: 4 },
        });
        const { token, targetUrl, qrDataUrl } = await buildTableQr(
          appUrl,
          branch.slug,
          branchId,
          addTableNumber
        );
        await prisma.qrCode.create({
          data: { branchId, tableId: table.id, token, targetUrl, qrDataUrl },
        });
      }
    }

    if (regenerateQrs) {
      const tables = await prisma.table.findMany({
        where: { branchId },
        include: { qrCode: true },
      });
      for (const table of tables) {
        const { token, targetUrl, qrDataUrl } = await buildTableQr(
          appUrl,
          branch.slug,
          branchId,
          table.tableNumber
        );
        if (table.qrCode) {
          await prisma.qrCode.update({
            where: { id: table.qrCode.id },
            data: { targetUrl, qrDataUrl },
          });
        } else {
          await prisma.qrCode.create({
            data: { branchId, tableId: table.id, token, targetUrl, qrDataUrl },
          });
        }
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
