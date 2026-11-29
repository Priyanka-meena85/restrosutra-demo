import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { requireBranchAccess } from '@/lib/auth';
import { emitRealtimeEvent } from '@/lib/realtime';
import { ReservationStatus, TableStatus, UserRole } from '@prisma/client';

const patchReservationSchema = z.object({
  status: z.nativeEnum(ReservationStatus).optional(),
  tableNumber: z.number().int().min(1).max(200).optional().nullable(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.tableReservation.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Reservation not found' }, { status: 404 });
    }

    const { error } = await requireBranchAccess(existing.branchId, [
      UserRole.SUPER_ADMIN,
      UserRole.OWNER,
      UserRole.BRANCH_MANAGER,
      UserRole.WAITER,
    ]);
    if (error) return error;

    const body = await req.json();
    const parsed = patchReservationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const updated = await prisma.tableReservation.update({
      where: { id },
      data: {
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        ...(parsed.data.tableNumber !== undefined ? { tableNumber: parsed.data.tableNumber } : {}),
      },
      include: { branch: { select: { id: true, name: true } } },
    });

    const assignedTable = parsed.data.tableNumber ?? existing.tableNumber;
    if (parsed.data.status === ReservationStatus.SEATED && assignedTable) {
      await prisma.table
        .updateMany({
          where: { branchId: existing.branchId, tableNumber: assignedTable },
          data: { status: TableStatus.OCCUPIED },
        })
        .catch(() => {});
    }

    await emitRealtimeEvent({
      type: 'reservation.updated',
      branchId: existing.branchId,
      payload: { id: updated.id, status: updated.status },
    });

    return NextResponse.json({ reservation: updated });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to update reservation');
  }
}
