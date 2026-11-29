import { NextRequest, NextResponse } from 'next/server';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { OrderStatus, PaymentMethod, PaymentStatus, UserRole } from '@prisma/client';

export async function GET(req: NextRequest) {
  const { error, session } = await requireRole([
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
  ]);
  if (error || !session) return error!;

  const selectedBranchId = req.nextUrl.searchParams.get('branchId');
  const expenseRange = req.nextUrl.searchParams.get('range') || 'all';
  const restaurantId = session.user.restaurantId;

  let expenseStartDate: Date | undefined;
  if (expenseRange === 'today') {
    expenseStartDate = new Date();
    expenseStartDate.setHours(0, 0, 0, 0);
  } else if (expenseRange === 'week') {
    expenseStartDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  } else if (expenseRange === 'month') {
    expenseStartDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  }

  if (!restaurantId && session.user.role !== UserRole.SUPER_ADMIN) {
    return NextResponse.json({ error: 'No restaurant associated' }, { status: 400 });
  }

  try {
  const branchWhere =
    session.user.role === UserRole.BRANCH_MANAGER
      ? { id: session.user.branchId! }
      : restaurantId
      ? { restaurantId }
      : {};

  const branches = await prisma.branch.findMany({
    where: branchWhere,
    include: {
      tables: { orderBy: { tableNumber: 'asc' } },
      stockItems: { orderBy: { name: 'asc' } },
      staff: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  const targetBranchIds =
    selectedBranchId && branches.some((b) => b.id === selectedBranchId)
      ? [selectedBranchId]
      : branches.map((b) => b.id);

  const [orders, payments, restaurant, expenses] = await Promise.all([
    prisma.order.findMany({
      where: { branchId: { in: targetBranchIds } },
      include: { items: true, payments: true, branch: { select: { name: true } }, waiter: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.payment.findMany({
      where: { branchId: { in: targetBranchIds }, status: PaymentStatus.PAID },
    }),
    restaurantId
      ? prisma.restaurant.findUnique({ where: { id: restaurantId } })
      : Promise.resolve(null),
    prisma.expense.findMany({
      where: {
        branchId: { in: targetBranchIds },
        ...(expenseStartDate ? { createdAt: { gte: expenseStartDate } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 35,
    }),
  ]);

  const totalSale = payments.reduce((sum, p) => sum + p.amount, 0);
  const cashSale = payments
    .filter((p) => p.method === PaymentMethod.CASH)
    .reduce((s, p) => s + p.amount, 0);
  const upiSale = payments
    .filter((p) => p.method === PaymentMethod.UPI || p.method === PaymentMethod.RAZORPAY)
    .reduce((s, p) => s + p.amount, 0);
  const cardSale = payments
    .filter((p) => p.method === PaymentMethod.CARD)
    .reduce((s, p) => s + p.amount, 0);

  // Top dish aggregation
  const dishCounts = new Map<string, number>();
  for (const o of orders) {
    for (const item of o.items) {
      dishCounts.set(item.name, (dishCounts.get(item.name) || 0) + item.quantity);
    }
  }
  const topDishes = Array.from(dishCounts.entries())
    .map(([name, plates]) => ({ name, plates }))
    .sort((a, b) => b.plates - a.plates)
    .slice(0, 5);

  // Fastest staff
  const allStaff = branches.flatMap((b) => b.staff);
  const fastestStaff = [...allStaff].sort((a, b) => a.avgServeMin - b.avgServeMin)[0] || null;

  // Leakage control: active/ready kitchen orders without generated bill
  const unbilledOrders = orders.filter(
    (o) => !o.billGenerated && o.status !== OrderStatus.CANCELLED
  );

  // Low stock alerts
  const lowStockAlerts = branches.flatMap((b) =>
    b.stockItems
      .filter((s) => s.quantity < s.minThreshold)
      .map((s) => ({ ...s, branchName: b.name }))
  );

  // Night Closing View: per-branch Z-report breakdown
  const allBranchPayments = await prisma.payment.findMany({
    where: {
      branchId: { in: branches.map((b) => b.id) },
      status: PaymentStatus.PAID,
    },
  });

  const branchZReports = branches.map((b) => {
    const bp = allBranchPayments.filter((p) => p.branchId === b.id);
    const total = bp.reduce((s, p) => s + p.amount, 0);
    const cash = bp.filter((p) => p.method === PaymentMethod.CASH).reduce((s, p) => s + p.amount, 0);
    const upi = bp
      .filter((p) => p.method === PaymentMethod.UPI || p.method === PaymentMethod.RAZORPAY)
      .reduce((s, p) => s + p.amount, 0);
    const card = bp.filter((p) => p.method === PaymentMethod.CARD).reduce((s, p) => s + p.amount, 0);
    return {
      branchId: b.id,
      branchName: b.name,
      gstNumber: b.gstNumber,
      upiId: b.upiId,
      cashDrawer: b.cashDrawer,
      totalSale: total,
      cashSale: cash,
      upiSale: upi,
      cardSale: card,
    };
  });

  const combinedNightTotal = branchZReports.reduce((s, r) => s + r.totalSale, 0);

  const ratedOrders = orders.filter((o) => o.tasteRating !== null && o.serviceRating !== null);
  const tasteAvg =
    ratedOrders.length > 0
      ? Math.round((ratedOrders.reduce((s, o) => s + (o.tasteRating || 0), 0) / ratedOrders.length) * 10) / 10
      : 4.8;
  const serviceAvg =
    ratedOrders.length > 0
      ? Math.round((ratedOrders.reduce((s, o) => s + (o.serviceRating || 0), 0) / ratedOrders.length) * 10) / 10
      : 4.4;

  const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);
  const totalDue = expenses.filter((e) => !e.isPaid).reduce((s, e) => s + (e.dueAmount || e.amount), 0);
  const netProfit = totalSale - totalExpense;

  const recentFeedback = ratedOrders.slice(0, 8).map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    tableNumber: o.tableNumber,
    tasteRating: o.tasteRating!,
    serviceRating: o.serviceRating!,
    feedbackComment: o.feedbackComment,
    feedbackResolved: o.feedbackResolved,
    waiterName: o.waiter?.name || null,
    createdAt: o.createdAt,
  }));

  return NextResponse.json({
    restaurant,
    branches,
    summary: {
      totalSale,
      cashSale,
      upiSale,
      cardSale,
      totalExpense,
      totalDue,
      netProfit,
      topDishes,
      fastestStaff,
      unbilledCount: unbilledOrders.length,
      lowStockCount: lowStockAlerts.length,
      feedback: {
        tasteAvg,
        serviceAvg,
        totalRatings: ratedOrders.length,
      },
    },
    expenses: expenses.slice(0, 12),
    recentFeedback,
    unbilledOrders,
    lowStockAlerts,
    orders: orders.slice(0, 30),
    staffPerformance: allStaff,
    nightClosing: {
      combinedTotal: combinedNightTotal,
      branchZReports,
    },
  });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to load owner dashboard');
  }
}
