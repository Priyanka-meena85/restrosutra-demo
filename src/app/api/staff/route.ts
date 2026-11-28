import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { requireBranchAccess, requireRole } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { sanitizeText, verifySameOrigin } from '@/lib/security';
import { UserRole } from '@prisma/client';

const createStaffSchema = z.object({
  branchId: z.string().min(1),
  name: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().max(20).optional(),
  password: z.string().min(8).max(100),
  role: z.enum(['BRANCH_MANAGER', 'KITCHEN_STAFF', 'WAITER']),
});

const toggleStaffSchema = z.object({
  staffId: z.string().min(1),
  isOnDuty: z.boolean(),
});

export async function GET() {
  const { error, session } = await requireRole([
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.SUPER_ADMIN,
  ]);
  if (error || !session) return error!;

  try {
    const where =
      session.user.role === UserRole.OWNER
        ? { branch: { restaurantId: session.user.restaurantId! } }
        : session.user.role === UserRole.BRANCH_MANAGER
        ? { branchId: session.user.branchId! }
        : {};

    const staff = await prisma.staff.findMany({
      where,
      include: {
        branch: { select: { id: true, name: true } },
        user: { select: { email: true, isActive: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ staff });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to load staff');
  }
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { error, session } = await requireBranchAccess(parsed.data.branchId, [
      UserRole.OWNER,
      UserRole.BRANCH_MANAGER,
      UserRole.SUPER_ADMIN,
    ]);
    if (error || !session) return error!;

    const email = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
    }

    const branch = await prisma.branch.findUnique({
      where: { id: parsed.data.branchId },
      select: { id: true, restaurantId: true },
    });
    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: sanitizeText(parsed.data.name),
          email,
          phone: parsed.data.phone ? sanitizeText(parsed.data.phone) : null,
          passwordHash,
          role: parsed.data.role as UserRole,
          restaurantId: branch.restaurantId,
          branchId: branch.id,
        },
      });

      return tx.staff.create({
        data: {
          userId: user.id,
          branchId: branch.id,
          name: sanitizeText(parsed.data.name),
          role: parsed.data.role as UserRole,
          phone: parsed.data.phone ? sanitizeText(parsed.data.phone) : null,
        },
        include: {
          branch: { select: { id: true, name: true } },
          user: { select: { email: true, isActive: true } },
        },
      });
    });

    await logAudit({
      restaurantId: branch.restaurantId,
      branchId: branch.id,
      userId: session.user.id,
      actorEmail: session.user.email || 'owner',
      actorRole: session.user.role,
      action: 'STAFF_CREATED',
      entityType: 'Staff',
      entityId: created.id,
      metadata: { role: parsed.data.role, email },
    });

    return NextResponse.json({ staff: created }, { status: 201 });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to create staff');
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = toggleStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const existing = await prisma.staff.findUnique({ where: { id: parsed.data.staffId } });
    if (!existing) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    const { error } = await requireBranchAccess(existing.branchId, [
      UserRole.OWNER,
      UserRole.BRANCH_MANAGER,
      UserRole.SUPER_ADMIN,
    ]);
    if (error) return error;

    const updated = await prisma.staff.update({
      where: { id: existing.id },
      data: { isOnDuty: parsed.data.isOnDuty },
    });

    return NextResponse.json({ staff: updated });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to update staff');
  }
}
