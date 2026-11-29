import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { requireBranchAccess, requireRole } from '@/lib/auth';
import { sanitizeText } from '@/lib/security';
import { UserRole } from '@prisma/client';

const createExpenseSchema = z.object({
  branchId: z.string().min(1),
  title: z.string().min(1).max(120),
  category: z.enum(['INVENTORY', 'UTILITIES', 'SALARY', 'OTHER']).default('INVENTORY'),
  amount: z.number().positive(),
  vendorName: z.string().max(80).optional(),
  isPaid: z.boolean().default(true),
  dueAmount: z.number().min(0).default(0),
});

const patchExpenseSchema = z.object({
  id: z.string().min(1),
  isPaid: z.boolean(),
});

export async function GET(req: NextRequest) {
  const { error, session } = await requireRole([
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
  ]);
  if (error || !session) return error!;

  const branchId = req.nextUrl.searchParams.get('branchId');
  const range = req.nextUrl.searchParams.get('range');
  const unpaidOnly = req.nextUrl.searchParams.get('unpaid') === 'true';
  const restaurantId = session.user.restaurantId;

  try {
    const branches = await prisma.branch.findMany({
      where:
        session.user.role === UserRole.BRANCH_MANAGER
          ? { id: session.user.branchId! }
          : restaurantId
          ? { restaurantId }
          : {},
      select: { id: true },
    });
    const allowedIds = branches.map((b) => b.id);
    const targetIds = branchId && allowedIds.includes(branchId) ? [branchId] : allowedIds;

    let startDate: Date | undefined;
    if (range === 'today') {
      startDate = new Date();
      startDate.setHours(0, 0, 0, 0);
    } else if (range === 'week') {
      startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === 'month') {
      startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    }

    const where: Record<string, unknown> = { branchId: { in: targetIds } };
    if (startDate) where.createdAt = { gte: startDate };
    if (unpaidOnly) where.isPaid = false;

    const expenses = await prisma.expense.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({ expenses, unpaidCount: expenses.filter((e) => !e.isPaid).length });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to load expenses');
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createExpenseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { error } = await requireBranchAccess(parsed.data.branchId, [
      UserRole.SUPER_ADMIN,
      UserRole.OWNER,
      UserRole.BRANCH_MANAGER,
    ]);
    if (error) return error;

    const expense = await prisma.expense.create({
      data: {
        branchId: parsed.data.branchId,
        title: sanitizeText(parsed.data.title),
        category: parsed.data.category,
        amount: parsed.data.amount,
        vendorName: parsed.data.vendorName ? sanitizeText(parsed.data.vendorName) : null,
        isPaid: parsed.data.isPaid,
        dueAmount: parsed.data.isPaid ? 0 : parsed.data.dueAmount || parsed.data.amount,
      },
    });

    return NextResponse.json({ expense }, { status: 201 });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to create expense');
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = patchExpenseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const existing = await prisma.expense.findUnique({ where: { id: parsed.data.id } });
    if (!existing) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
    }

    const { error } = await requireBranchAccess(existing.branchId, [
      UserRole.SUPER_ADMIN,
      UserRole.OWNER,
      UserRole.BRANCH_MANAGER,
    ]);
    if (error) return error;

    const updated = await prisma.expense.update({
      where: { id: existing.id },
      data: {
        isPaid: parsed.data.isPaid,
        dueAmount: parsed.data.isPaid ? 0 : existing.amount,
      },
    });

    return NextResponse.json({ expense: updated });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to update expense');
  }
}
