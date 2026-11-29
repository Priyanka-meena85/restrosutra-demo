import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { verifyBranchProximity } from '@/lib/geo';
import { checkRateLimit, getClientIp, sanitizeText, verifySameOrigin } from '@/lib/security';
import { emitRealtimeEvent } from '@/lib/realtime';
import { sendBranchPush } from '@/lib/pushBranch';
import { triggerOrderAutomation } from '@/lib/automation';
import { logAudit } from '@/lib/audit';
import { OrderStatus, OrderType, TableStatus, UserRole } from '@prisma/client';

const createOrderSchema = z.object({
  branchId: z.string().min(1),
  orderType: z.nativeEnum(OrderType).default(OrderType.DINE_IN),
  tableNumber: z.number().int().positive().optional().nullable(),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  qrToken: z.string().max(32).optional().nullable(),
  deliveryAddress: z.string().max(300).optional().nullable(),
  customerName: z.string().max(80).optional().nullable(),
  customerPhone: z.string().max(20).optional().nullable(),
  notes: z.string().max(300).optional().nullable(),
  idempotencyKey: z.string().max(100).optional().nullable(),
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
        customizationIds: z.array(z.string()).default([]),
      })
    )
    .min(1),
});

export async function GET(req: NextRequest) {
  const { error, session } = await requireRole([
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.KITCHEN_STAFF,
    UserRole.WAITER,
  ]);
  if (error || !session) return error!;

  const branchIdParam = req.nextUrl.searchParams.get('branchId');
  const statusParam = req.nextUrl.searchParams.get('status');

  const where: Record<string, unknown> = {};

  if (session.user.role === UserRole.SUPER_ADMIN) {
    if (branchIdParam) where.branchId = branchIdParam;
  } else if (session.user.role === UserRole.OWNER) {
    where.restaurantId = session.user.restaurantId;
    if (branchIdParam) where.branchId = branchIdParam;
  } else {
    // Staff strictly isolated to their own branch
    where.branchId = session.user.branchId;
  }

  if (statusParam) {
    where.status = { in: statusParam.split(',') as OrderStatus[] };
  }

  try {
    const orders = await prisma.order.findMany({
      where,
      include: {
        items: true,
        payments: true,
        waiter: { select: { id: true, name: true } },
        branch: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({ orders });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to fetch orders');
  }
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const rl = checkRateLimit(req, 'orders:create', 30, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many order requests' }, { status: 429 });
  }

  try {
    const raw = await req.json();
    const parsed = createOrderSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const input = parsed.data;

    // Idempotency check
    if (input.idempotencyKey) {
      const existing = await prisma.order.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: { items: true },
      });
      if (existing) {
        return NextResponse.json({ order: existing, deduplicated: true }, { status: 200 });
      }
    }

    const branch = await prisma.branch.findUnique({
      where: { id: input.branchId },
      include: {
        restaurant: true,
        menuOverrides: true,
      },
    });

    if (!branch || !branch.isActive || !branch.restaurant.isActive) {
      return NextResponse.json({ error: 'Branch not found or inactive' }, { status: 404 });
    }

    // Location Verification for Dine-In orders (100m Haversine check)
    // If customer scanned a valid QR code (qrToken matches), skip GPS check
    // This prevents indoor GPS drift from blocking legitimate dine-in orders
    if (input.orderType === OrderType.DINE_IN) {
      let qrVerified = false;
      if (input.qrToken && input.tableNumber) {
        const expectedToken = (await import('crypto')).default
          .createHash('sha256')
          .update(`${input.branchId}-${input.tableNumber}-restrosutra`)
          .digest('hex')
          .slice(0, 16);
        qrVerified = input.qrToken === expectedToken;
      }

      if (!qrVerified) {
        if (typeof input.latitude !== 'number' || typeof input.longitude !== 'number') {
          return NextResponse.json(
            { error: 'Location Verification Failed / Order Blocked: GPS coordinates required for dine-in. Scan the table QR to skip GPS.' },
            { status: 403 }
          );
        }
        const geo = verifyBranchProximity(
          input.latitude,
          input.longitude,
          branch.latitude,
          branch.longitude,
          branch.geoRadiusM
        );
        if (!geo.allowed) {
          return NextResponse.json(
            {
              error: `Location Verification Failed / Order Blocked (${geo.distanceMeters}m away, max ${branch.geoRadiusM}m allowed). Scan the table QR to bypass GPS.`,
              distanceMeters: geo.distanceMeters,
            },
            { status: 403 }
          );
        }
      }
    }

    if (input.orderType === OrderType.DELIVERY && (!input.deliveryAddress || input.deliveryAddress.trim().length < 5)) {
      return NextResponse.json({ error: 'Delivery address is required for delivery orders' }, { status: 400 });
    }

    // Load requested menu items & compute authoritative server-side prices
    const menuItemIds = input.items.map((i) => i.menuItemId);
    const dbItems = await prisma.menuItem.findMany({
      where: { id: { in: menuItemIds } },
      include: { customizations: true, ingredients: { include: { stockItem: true } } },
    });
    const dbItemMap = new Map(dbItems.map((i) => [i.id, i]));
    const overrideMap = new Map(branch.menuOverrides.map((o) => [o.menuItemId, o]));

    let subtotal = 0;
    const orderItemsPayload: Array<{
      menuItemId: string;
      name: string;
      quantity: number;
      unitPrice: number;
      customizations: Array<{ id: string; name: string; type: string; price: number }>;
      totalPrice: number;
    }> = [];

    for (const line of input.items) {
      const dbItem = dbItemMap.get(line.menuItemId);
      if (!dbItem) {
        return NextResponse.json({ error: `Menu item not found: ${line.menuItemId}` }, { status: 400 });
      }
      const override = overrideMap.get(dbItem.id);
      const isAvail = override?.isAvailable ?? dbItem.isAvailable;
      if (!isAvail) {
        return NextResponse.json({ error: `${dbItem.name} is currently SOLD OUT at ${branch.name}` }, { status: 400 });
      }

      const basePrice = override?.price ?? dbItem.price;
      const selectedCustomizations = dbItem.customizations
        .filter((c) => line.customizationIds.includes(c.id))
        .map((c) => ({ id: c.id, name: c.name, type: c.type, price: c.price }));

      const custDelta = selectedCustomizations.reduce((acc, c) => acc + c.price, 0);
      const unitPrice = basePrice + custDelta;
      const totalPrice = unitPrice * line.quantity;
      subtotal += totalPrice;

      orderItemsPayload.push({
        menuItemId: dbItem.id,
        name: dbItem.name,
        quantity: line.quantity,
        unitPrice,
        customizations: selectedCustomizations,
        totalPrice,
      });
    }

    const gstAmount = Math.round(subtotal * 0.05 * 100) / 100; // 5% GST
    const totalAmount = Math.round((subtotal + gstAmount) * 100) / 100;

    // Resolve table & assigned waiter
    let tableId: string | null = null;
    let waiterId: string | null = null;
    if (input.tableNumber) {
      const table = await prisma.table.findUnique({
        where: { branchId_tableNumber: { branchId: branch.id, tableNumber: input.tableNumber } },
      });
      if (table) {
        tableId = table.id;
        waiterId = table.assignedWaiterId;
      }
    }

    // Upsert customer if phone provided
    let customerId: string | null = null;
    if (input.customerPhone && input.customerPhone.trim().length >= 8) {
      const cleanPhone = sanitizeText(input.customerPhone);
      const customer = await prisma.customer.upsert({
        where: {
          restaurantId_phone: { restaurantId: branch.restaurantId, phone: cleanPhone },
        },
        update: {
          name: input.customerName ? sanitizeText(input.customerName) : undefined,
          totalVisits: { increment: 1 },
          totalSpent: { increment: totalAmount },
          lastVisitAt: new Date(),
          favoriteDish: orderItemsPayload[0]?.name,
        },
        create: {
          restaurantId: branch.restaurantId,
          phone: cleanPhone,
          name: input.customerName ? sanitizeText(input.customerName) : 'Guest',
          totalVisits: 1,
          totalSpent: totalAmount,
          favoriteDish: orderItemsPayload[0]?.name,
        },
      });
      customerId = customer.id;
    }

    // Generate next order number
    const lastOrder = await prisma.order.findFirst({
      where: { restaurantId: branch.restaurantId },
      orderBy: { orderNumber: 'desc' },
      select: { orderNumber: true },
    });
    const nextOrderNumber = Math.max(1042, (lastOrder?.orderNumber ?? 1041) + 1);

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber: nextOrderNumber,
          restaurantId: branch.restaurantId,
          branchId: branch.id,
          tableId,
          tableNumber: input.tableNumber ?? null,
          waiterId,
          customerId,
          orderType: input.orderType,
          status: OrderStatus.PLACED,
          subtotal,
          gstAmount,
          totalAmount,
          deliveryAddress: input.deliveryAddress ? sanitizeText(input.deliveryAddress) : null,
          customerName: input.customerName ? sanitizeText(input.customerName) : null,
          customerPhone: input.customerPhone ? sanitizeText(input.customerPhone) : null,
          notes: input.notes ? sanitizeText(input.notes) : null,
          idempotencyKey: input.idempotencyKey ?? null,
          items: {
            create: orderItemsPayload,
          },
        },
        include: { items: true },
      });

      if (tableId) {
        await tx.table.update({
          where: { id: tableId },
          data: { status: TableStatus.OCCUPIED },
        });
      }

      // Deduct linked stock & auto-mark unavailable if depleted
      for (const line of input.items) {
        const dbItem = dbItemMap.get(line.menuItemId);
        if (!dbItem) continue;
        for (const ing of dbItem.ingredients) {
          if (ing.stockItem.branchId !== branch.id) continue;
          const newQty = Math.max(0, ing.stockItem.quantity - ing.quantityUsed * line.quantity);
          await tx.stockItem.update({
            where: { id: ing.stockItemId },
            data: { quantity: newQty },
          });
          if (newQty < ing.quantityUsed) {
            await tx.branchMenuOverride.upsert({
              where: { branchId_menuItemId: { branchId: branch.id, menuItemId: dbItem.id } },
              update: { isAvailable: false },
              create: { branchId: branch.id, menuItemId: dbItem.id, isAvailable: false },
            });
          }
        }
      }

      return created;
    });

    await emitRealtimeEvent({
      type: 'order.created',
      branchId: branch.id,
      restaurantId: branch.restaurantId,
      data: { order },
    });

    sendBranchPush(branch.id, {
      title: `New Order #${order.orderNumber}`,
      body: `${order.tableNumber ? `Table #${order.tableNumber}` : order.orderType} — Rs ${order.totalAmount}`,
      url: '/waiter',
    }).catch(() => {});

    // Fire n8n & Google Sheets sync asynchronously
    triggerOrderAutomation({
      orderId: order.id,
      orderNumber: order.orderNumber,
      restaurantId: branch.restaurantId,
      branchId: branch.id,
      branchName: branch.name,
      orderType: order.orderType,
      tableNumber: order.tableNumber,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      totalAmount: order.totalAmount,
      items: order.items.map((i) => ({
        name: i.name,
        quantity: i.quantity,
        totalPrice: i.totalPrice,
      })),
      createdAt: order.createdAt.toISOString(),
    }).catch(() => {});

    await logAudit({
      restaurantId: branch.restaurantId,
      branchId: branch.id,
      actorEmail: input.customerPhone || 'guest@restrosutra',
      actorRole: 'CUSTOMER',
      action: 'ORDER_PLACED',
      entityType: 'Order',
      entityId: order.id,
      metadata: { orderNumber: order.orderNumber, totalAmount: order.totalAmount, orderType: order.orderType },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    console.error('POST /api/orders error:', err);
    return NextResponse.json({ error: 'Failed to place order' }, { status: 500 });
  }
}
