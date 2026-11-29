import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { checkRateLimit, sanitizeText, verifySameOrigin } from '@/lib/security';
import { emitRealtimeEvent } from '@/lib/realtime';
import { sendBranchPush } from '@/lib/pushBranch';
import { ReservationStatus, UserRole } from '@prisma/client';

const createReservationSchema = z.object({
  branchId: z.string().min(1),
  customerName: z.string().min(2).max(80),
  customerPhone: z.string().min(10).max(20),
  partySize: z.number().int().min(1).max(30),
  reservedFor: z.string().min(1),
  tableNumber: z.number().int().min(1).max(200).optional().nullable(),
  preOrderNotes: z.string().max(400).optional().nullable(),
  preOrderItems: z
    .array(
      z.object({
        menuItemId: z.string(),
        name: z.string(),
        quantity: z.number().int().min(1).max(20),
        price: z.number().min(0),
      })
    )
    .optional(),
});

export async function GET(req: NextRequest) {
  const publicMeta = req.nextUrl.searchParams.get('publicMeta') === 'true';
  const phone = req.nextUrl.searchParams.get('phone')?.trim();

  // Public metadata for /reserve page (branches + menu items for pre-booking)
  if (publicMeta) {
    try {
      const branches = await prisma.branch.findMany({
        where: { isActive: true, restaurant: { isActive: true } },
        select: {
          id: true,
          name: true,
          slug: true,
          address: true,
          tables: { select: { tableNumber: true, capacity: true }, orderBy: { tableNumber: 'asc' } },
          restaurant: {
            select: {
              id: true,
              name: true,
              menus: {
                where: { isActive: true },
                select: {
                  items: {
                    where: { isAvailable: true },
                    select: { id: true, name: true, price: true, category: true, isVeg: true },
                    orderBy: { isSignature: 'desc' },
                    take: 25,
                  },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      });

      return NextResponse.json({ branches });
    } catch (err) {
      return dbErrorResponse(err, 'Failed to load reservation options');
    }
  }

  // Public phone lookup for customers checking their reservations
  if (phone) {
    const rl = checkRateLimit(req, 'reservations:phone', 20, 60_000);
    if (!rl.ok) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length < 10) {
      return NextResponse.json({ error: 'Valid 10-digit phone number required' }, { status: 400 });
    }
    try {
      const reservations = await prisma.tableReservation.findMany({
        where: { customerPhone: { contains: cleanPhone } },
        include: { branch: { select: { id: true, name: true, slug: true } } },
        orderBy: { reservedFor: 'desc' },
        take: 15,
      });
      return NextResponse.json({ reservations });
    } catch (err) {
      return dbErrorResponse(err, 'Failed to load reservations');
    }
  }

  // Staff / Owner view
  const { error, session } = await requireRole([
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.WAITER,
  ]);
  if (error || !session) return error!;

  const branchIdParam = req.nextUrl.searchParams.get('branchId');
  const where: Record<string, unknown> = {};

  if (session.user.role === UserRole.SUPER_ADMIN) {
    if (branchIdParam) where.branchId = branchIdParam;
  } else if (session.user.role === UserRole.OWNER) {
    const ownerBranches = await prisma.branch.findMany({
      where: { restaurantId: session.user.restaurantId! },
      select: { id: true },
    });
    const ids = ownerBranches.map((b) => b.id);
    where.branchId = branchIdParam && ids.includes(branchIdParam) ? branchIdParam : { in: ids };
  } else {
    where.branchId = session.user.branchId!;
  }

  try {
    const reservations = await prisma.tableReservation.findMany({
      where,
      include: { branch: { select: { id: true, name: true, slug: true } } },
      orderBy: { reservedFor: 'asc' },
      take: 50,
    });
    return NextResponse.json({ reservations });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to load reservations');
  }
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const rl = checkRateLimit(req, 'reservations:create', 15, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many reservation requests. Please wait.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = createReservationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const input = parsed.data;
    const reservedDate = new Date(input.reservedFor);
    if (isNaN(reservedDate.getTime())) {
      return NextResponse.json({ error: 'Invalid reservation date/time' }, { status: 400 });
    }

    const branch = await prisma.branch.findUnique({
      where: { id: input.branchId },
      select: { id: true, restaurantId: true, isActive: true, name: true },
    });
    if (!branch || !branch.isActive) {
      return NextResponse.json({ error: 'Selected branch not found' }, { status: 404 });
    }

    const cleanPhone = sanitizeText(input.customerPhone);
    const cleanName = sanitizeText(input.customerName);

    const reservation = await prisma.tableReservation.create({
      data: {
        branchId: branch.id,
        customerName: cleanName,
        customerPhone: cleanPhone,
        partySize: input.partySize,
        reservedFor: reservedDate,
        tableNumber: input.tableNumber ?? null,
        preOrderNotes: input.preOrderNotes ? sanitizeText(input.preOrderNotes) : null,
        preOrderItems: input.preOrderItems ?? undefined,
        status: ReservationStatus.PENDING,
      },
      include: { branch: { select: { id: true, name: true, slug: true } } },
    });

    // Capture guest in CRM automatically
    await prisma.customer
      .upsert({
        where: {
          restaurantId_phone: { restaurantId: branch.restaurantId, phone: cleanPhone },
        },
        update: { name: cleanName },
        create: {
          restaurantId: branch.restaurantId,
          name: cleanName,
          phone: cleanPhone,
        },
      })
      .catch(() => {});

    await emitRealtimeEvent({
      type: 'reservation.created',
      branchId: branch.id,
      data: {
        id: reservation.id,
        customerName: reservation.customerName,
        partySize: reservation.partySize,
        reservedFor: reservation.reservedFor,
      },
    });

    sendBranchPush(branch.id, {
      title: 'New Table Reservation',
      body: `${reservation.customerName} booked for ${reservation.partySize} guests`,
      url: '/waiter',
    }).catch(() => {});

    return NextResponse.json({ reservation }, { status: 201 });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to create reservation');
  }
}
