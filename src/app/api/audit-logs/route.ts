import { NextResponse } from 'next/server';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { UserRole } from '@prisma/client';

export async function GET() {
  const { error, session } = await requireRole([
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
  ]);
  if (error || !session) return error!;

  const where =
    session.user.role === UserRole.SUPER_ADMIN
      ? {}
      : session.user.role === UserRole.OWNER
      ? { restaurantId: session.user.restaurantId! }
      : { branchId: session.user.branchId! };

  try {
    const logs = await prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({ logs });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to load audit logs');
  }
}
