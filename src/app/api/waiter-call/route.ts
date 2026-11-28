import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { requireBranchAccess, requireRole } from '@/lib/auth';
import { emitRealtimeEvent } from '@/lib/realtime';
import { checkRateLimit, verifySameOrigin } from '@/lib/security';
import { UserRole } from '@prisma/client';

const waiterCallSchema = z.object({
  branchId: z.string().min(1),
  tableNumber: z.number().int().positive(),
});

export async function GET(req: NextRequest) {
  const { error, session } = await requireRole([
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.WAITER,
  ]);
  if (error || !session) return error!;

  const branchId = req.nextUrl.searchParams.get('branchId') || session.user.branchId;
  if (!branchId) {
    return NextResponse.json({ calls: [] });
  }

  const { error: branchErr } = await requireBranchAccess(branchId, [
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.WAITER,
  ]);
  if (branchErr) return branchErr;

  try {
    const calls = await prisma.waiterCall.findMany({
      where: { branchId, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ calls });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to load waiter calls');
  }
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  const rl = checkRateLimit(req, 'waiter-call', 15, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Please wait before calling waiter again' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = waiterCallSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const table = await prisma.table.findUnique({
      where: {
        branchId_tableNumber: {
          branchId: parsed.data.branchId,
          tableNumber: parsed.data.tableNumber,
        },
      },
      include: { branch: true },
    });

    if (!table) {
      return NextResponse.json({ error: 'Table not found' }, { status: 404 });
    }

    const call = await prisma.waiterCall.create({
      data: {
        branchId: table.branchId,
        tableId: table.id,
        tableNumber: table.tableNumber,
      },
    });

    await emitRealtimeEvent({
      type: 'waiter.called',
      branchId: table.branchId,
      restaurantId: table.branch.restaurantId,
      data: { call },
    });

    return NextResponse.json({ call, message: `Waiter notified for Table ${table.tableNumber}` }, { status: 201 });
  } catch (err) {
    console.error('POST /api/waiter-call error:', err);
    return NextResponse.json({ error: 'Failed to notify waiter' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const callId = body?.callId as string;
  if (!callId) {
    return NextResponse.json({ error: 'callId required' }, { status: 400 });
  }

  const existing = await prisma.waiterCall.findUnique({ where: { id: callId } });
  if (!existing) {
    return NextResponse.json({ error: 'Waiter call not found' }, { status: 404 });
  }

  const { error } = await requireBranchAccess(existing.branchId, [
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.WAITER,
  ]);
  if (error) return error;

  const updated = await prisma.waiterCall.update({
    where: { id: callId },
    data: { status: 'ACKNOWLEDGED' },
  });

  await emitRealtimeEvent({
    type: 'waiter.acknowledged',
    branchId: existing.branchId,
    data: { call: updated },
  });

  return NextResponse.json({ call: updated });
}
