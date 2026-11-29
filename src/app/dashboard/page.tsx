'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/ui/Navbar';
import { useAuthGuard } from '@/components/auth/AuthGuard';
import {
  AnimatedCounter,
  Sales3DBarChart,
  TiltMenuCard,
} from '@/components/ui/LuxuryEffects';
import {
  IndianRupee,
  TrendingUp,
  Award,
  AlertTriangle,
  ArrowRight,
  Wallet,
  Star,
  CalendarClock,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

interface DashboardData {
  restaurant: { id: string; name: string; razorpayMode: string } | null;
  branches: Array<{
    id: string;
    name: string;
    tables: Array<{ id: string; tableNumber: number; status: string }>;
  }>;
  summary: {
    totalSale: number;
    cashSale: number;
    upiSale: number;
    cardSale: number;
    totalExpense?: number;
    totalDue?: number;
    netProfit?: number;
    topDishes: Array<{ name: string; plates: number }>;
    fastestStaff: { name: string; avgServeMin: number; ordersHandled: number } | null;
    unbilledCount: number;
    lowStockCount: number;
    feedback?: { tasteAvg: number; serviceAvg: number; totalRatings: number };
  };
  expenses?: Array<{
    id: string;
    title: string;
    category: string;
    amount: number;
    vendorName: string | null;
    isPaid: boolean;
    dueAmount: number;
    createdAt: string;
  }>;
  recentFeedback?: Array<{
    id: string;
    orderNumber: number;
    tableNumber: number | null;
    tasteRating: number;
    serviceRating: number;
    feedbackComment: string | null;
    feedbackResolved?: boolean;
    waiterName: string | null;
    createdAt: string;
  }>;
  staffPerformance: Array<{
    id: string;
    name: string;
    role: string;
    avgServeMin: number;
    ordersHandled: number;
  }>;
  nightClosing: {
    combinedTotal: number;
    branchZReports: Array<{
      branchId: string;
      branchName: string;
      totalSale: number;
    }>;
  };
}

export default function DashboardPage() {
  const { status } = useAuthGuard(['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN']);
  const { showToast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [reservationCount, setReservationCount] = useState(0);
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<'INVENTORY' | 'UTILITIES' | 'SALARY' | 'OTHER'>('INVENTORY');
  const [expAmount, setExpAmount] = useState('');
  const [expVendor, setExpVendor] = useState('');
  const [expPaid, setExpPaid] = useState(true);
  const [savingExp, setSavingExp] = useState(false);
  const [expRange, setExpRange] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');

  const loadDashboard = useCallback(
    (range: 'all' | 'today' | 'week' | 'month' = expRange, branchId: string = selectedBranchId) => {
      const qs = new URLSearchParams({ range });
      if (branchId) qs.set('branchId', branchId);
      fetch(`/api/owner/dashboard?${qs.toString()}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d) setData(d); })
        .catch(() => {});
      const rQs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
      fetch(`/api/reservations${rQs}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d && Array.isArray(d.reservations)) {
            const active = d.reservations.filter(
              (r: { status: string }) => r.status !== 'CANCELLED' && r.status !== 'COMPLETED'
            );
            setReservationCount(active.length);
          }
        })
        .catch(() => {});
    },
    [expRange, selectedBranchId]
  );

  useEffect(() => {
    loadDashboard(expRange, selectedBranchId);
  }, [loadDashboard, expRange, selectedBranchId]);

  const markFeedbackResolved = async (orderId: string) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ feedbackResolved: true }),
    });
    if (res.ok) {
      showToast('Feedback marked resolved');
      loadDashboard(expRange, selectedBranchId);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const branchId = data?.branches[0]?.id;
    const amountNum = parseFloat(expAmount);
    if (!branchId || !expTitle.trim() || isNaN(amountNum) || amountNum <= 0) return;
    setSavingExp(true);
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        branchId,
        title: expTitle.trim(),
        category: expCategory,
        amount: amountNum,
        vendorName: expVendor.trim() || undefined,
        isPaid: expPaid,
        dueAmount: expPaid ? 0 : amountNum,
      }),
    });
    setSavingExp(false);
    if (res.ok) {
      setExpTitle('');
      setExpAmount('');
      setExpVendor('');
      setExpPaid(true);
      showToast('Expense added');
      await loadDashboard();
    }
  };

  const toggleExpensePaid = async (id: string, currentPaid: boolean) => {
    const res = await fetch('/api/expenses', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, isPaid: !currentPaid }),
    });
    if (res.ok) {
      showToast(currentPaid ? 'Marked unpaid' : 'Expense marked paid');
      await loadDashboard();
    }
  };

  return (
    <div className="min-h-screen bg-[#14110E] text-[#FFF9ED]">
      <Navbar title="Owner Dashboard" />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold gold-gradient-text">
              {data?.restaurant?.name || 'Spice Garden'} — Executive Overview
            </h1>
            <p className="text-xs text-[#D6C7AE]">
              Live Today Sale • Top Dishes • Staff Speed • Leakage Control
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {data && data.branches.length > 1 && (
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="rounded-xl border border-[#D4AF37]/35 bg-[#1E1914] px-3 py-2 text-xs font-semibold text-[#FFF9ED] outline-none"
              >
                <option value="">All Branches</option>
                {data.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
            <Link
              href="/branches"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#1E1914] px-4 py-2 text-xs font-semibold hover:border-[#D4AF37]"
            >
              Manage Branches <ArrowRight className="h-3.5 w-3.5 text-[#D4AF37]" />
            </Link>
            <Link
              href="/billing"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#14110E]"
            >
              Z-Report &amp; Billing
            </Link>
          </div>
        </div>

        {!data && (
          <div className="mt-6 space-y-6">
            {status === 'unauthenticated' ? (
              <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-8 text-center text-sm text-[#D6C7AE]">
                Redirecting to login...
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-32 animate-pulse rounded-2xl border border-[#D4AF37]/15 bg-[#1E1914] p-5"
                  >
                    <div className="h-3 w-24 rounded bg-[#28211A]" />
                    <div className="mt-4 h-7 w-32 rounded bg-[#28211A]" />
                    <div className="mt-3 h-3 w-40 rounded bg-[#28211A]" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {data && (
          <div className="mt-6 space-y-6">
            {/* Animated KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <TiltMenuCard className="rounded-2xl border border-[#D4AF37]/25 bg-[#1E1914] p-5">
                <div className="flex items-center justify-between text-xs text-[#D6C7AE]">
                  <span>Today Total Sale</span>
                  <IndianRupee className="h-4 w-4 text-[#D4AF37]" />
                </div>
                <div className="font-display mt-2 text-3xl font-bold text-[#FFF9ED]">
                  <AnimatedCounter value={data.summary.totalSale} />
                </div>
                <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-[#D6C7AE]">
                  <span>UPI: Rs {data.summary.upiSale.toLocaleString('en-IN')}</span>
                  <span>Cash: Rs {data.summary.cashSale.toLocaleString('en-IN')}</span>
                  <span className="font-semibold text-[#D4AF37]">
                    Net: Rs {(data.summary.netProfit ?? data.summary.totalSale).toLocaleString('en-IN')}
                  </span>
                </div>
              </TiltMenuCard>

              <TiltMenuCard className="rounded-2xl border border-[#D4AF37]/25 bg-[#1E1914] p-5">
                <div className="flex items-center justify-between text-xs text-[#D6C7AE]">
                  <span>Top Selling Dish</span>
                  <TrendingUp className="h-4 w-4 text-[#D4AF37]" />
                </div>
                <div className="font-display mt-2 text-xl font-bold">
                  {data.summary.topDishes[0]?.name || 'Chicken Biryani'}
                </div>
                <div className="mt-1 text-xs font-semibold text-[#D4AF37]">
                  {data.summary.topDishes[0]?.plates || 0} plates sold today
                </div>
              </TiltMenuCard>

              <TiltMenuCard className="rounded-2xl border border-[#D4AF37]/25 bg-[#1E1914] p-5">
                <div className="flex items-center justify-between text-xs text-[#D6C7AE]">
                  <span>Fastest Staff</span>
                  <Award className="h-4 w-4 text-[#D4AF37]" />
                </div>
                <div className="font-display mt-2 text-xl font-bold">
                  {data.summary.fastestStaff?.name || 'Waiter Ali'}
                </div>
                <div className="mt-1 text-xs text-[#D4AF37]">
                  {data.summary.fastestStaff?.avgServeMin || 6} min avg •{' '}
                  {data.summary.fastestStaff?.ordersHandled || 0} orders
                </div>
              </TiltMenuCard>

              <TiltMenuCard className="rounded-2xl border border-[#D4AF37]/40 bg-[#1E1914] p-5">
                <div className="flex items-center justify-between text-xs text-[#D4AF37]">
                  <span>Customer Feedback &amp; Control</span>
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div className="font-display mt-2 text-lg font-bold text-[#FFF9ED]">
                  Taste {data.summary.feedback?.tasteAvg ?? 4.8}★ | Service {data.summary.feedback?.serviceAvg ?? 4.4}★
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-[#D6C7AE]">
                  <span>
                    {data.summary.unbilledCount} Unbilled • {data.summary.lowStockCount} Low Stock
                  </span>
                  <Link
                    href="/waiter"
                    className="inline-flex items-center gap-1 font-bold text-[#D4AF37] hover:underline"
                  >
                    <CalendarClock className="h-3 w-3" /> {reservationCount} Bookings
                  </Link>
                </div>
              </TiltMenuCard>
            </div>

            {/* 3D Bar Chart + Staff Performance */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-5">
                <h2 className="font-display text-lg font-semibold mb-3">
                  3D Branch Sales Comparison
                </h2>
                <Sales3DBarChart
                  bars={data.nightClosing.branchZReports.map((b) => ({
                    label: b.branchName,
                    value: b.totalSale,
                    sublabel: 'Today Z-Total',
                  }))}
                />
              </div>

              <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-5">
                <h2 className="font-display text-lg font-semibold">Staff Performance</h2>
                <div className="mt-3 space-y-2.5">
                  {data.staffPerformance.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-xl border border-[#D4AF37]/10 bg-[#14110E] px-4 py-3 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#FFF9ED]">{s.name}</span>
                        <span className="ml-2 text-[#D6C7AE]">({s.role})</span>
                      </div>
                      <div>
                        <span className="font-bold text-[#D4AF37]">{s.avgServeMin} min avg</span>
                        <span className="ml-3 text-[#D6C7AE]">{s.ordersHandled} orders</span>
                      </div>
                    </div>
                  ))}
                </div>

                <h3 className="font-display mt-5 text-base font-semibold">Live Table Status</h3>
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {data.branches[0]?.tables.map((t) => (
                    <div
                      key={t.id}
                      className={`rounded-xl border p-2 text-center text-[11px] ${
                        t.status === 'OCCUPIED'
                          ? 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#D4AF37]'
                          : t.status === 'BILL_PENDING'
                          ? 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#D4AF37]'
                          : 'border-[#1E1914] bg-[#1E1914]/50 text-[#FFF9ED]'
                      }`}
                    >
                      <div className="font-bold">T{t.tableNumber}</div>
                      <div className="text-[9px]">{t.status}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Expenses & Vendor Dues + Recent Customer Ratings */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-[#D4AF37]" />
                    <h2 className="font-display text-lg font-semibold">P&amp;L Expenses &amp; Vendor Dues</h2>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['all', 'today', 'week', 'month'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setExpRange(r)}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase ${
                          expRange === r
                            ? 'bg-[#D4AF37] text-[#14110E]'
                            : 'border border-[#D4AF37]/20 bg-[#14110E] text-[#D6C7AE]'
                        }`}
                      >
                        {r === 'all' ? 'All' : r === 'today' ? 'Today' : r === 'week' ? 'Week' : 'Month'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="text-xs text-[#D6C7AE]">
                  Expense: <span className="font-bold text-[#FFF9ED]">Rs {(data.summary.totalExpense || 0).toLocaleString('en-IN')}</span>
                  {(data.summary.totalDue || 0) > 0 && (
                    <span className="ml-2 font-bold text-[#D4AF37]">
                      (Due: Rs {data.summary.totalDue?.toLocaleString('en-IN')})
                    </span>
                  )}
                </div>

                <form onSubmit={handleAddExpense} className="grid gap-2 sm:grid-cols-5 text-xs">
                  <input
                    required
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    placeholder="Item (e.g. Gas / Sabzi)"
                    className="rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 outline-none"
                  />
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value as 'INVENTORY' | 'UTILITIES' | 'SALARY' | 'OTHER')}
                    className="rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-2.5 py-2 outline-none text-[#FFF9ED]"
                  >
                    <option value="INVENTORY">Inventory</option>
                    <option value="UTILITIES">Utilities</option>
                    <option value="SALARY">Salary</option>
                    <option value="OTHER">Other</option>
                  </select>
                  <input
                    required
                    type="number"
                    min="1"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="Amount (Rs)"
                    className="rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 outline-none"
                  />
                  <input
                    value={expVendor}
                    onChange={(e) => setExpVendor(e.target.value)}
                    placeholder="Vendor (optional)"
                    className="rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExpPaid((v) => !v)}
                      className={`rounded-xl border px-2.5 py-2 font-semibold ${
                        expPaid
                          ? 'border-[#D4AF37]/30 bg-[#14110E] text-[#D6C7AE]'
                          : 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#D4AF37]'
                      }`}
                    >
                      {expPaid ? 'Paid' : 'Due'}
                    </button>
                    <button
                      type="submit"
                      disabled={savingExp}
                      className="flex-1 rounded-xl bg-[#D4AF37] px-3 py-2 font-bold text-[#14110E]"
                    >
                      {savingExp ? '...' : 'Add'}
                    </button>
                  </div>
                </form>

                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {(data.expenses || []).length === 0 ? (
                    <p className="text-xs text-[#D6C7AE]">No expenses logged yet today.</p>
                  ) : (
                    data.expenses?.map((ex) => (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between rounded-xl border border-[#D4AF37]/10 bg-[#14110E] px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[#FFF9ED]">{ex.title}</span>
                          {ex.vendorName && (
                            <span className="ml-2 text-[#D6C7AE]">• {ex.vendorName}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-[#FFF9ED]">Rs {ex.amount.toLocaleString('en-IN')}</span>
                          <button
                            onClick={() => toggleExpensePaid(ex.id, ex.isPaid)}
                            className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                              ex.isPaid
                                ? 'bg-[#28211A] text-[#D6C7AE]'
                                : 'bg-[#D4AF37] text-[#14110E]'
                            }`}
                          >
                            {ex.isPaid ? 'Paid' : 'Mark Paid'}
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 text-[#D4AF37]" />
                    <h2 className="font-display text-lg font-semibold">Recent Customer Ratings</h2>
                  </div>
                  <span className="text-xs text-[#D6C7AE]">
                    {data.summary.feedback?.totalRatings || 0} total ratings
                  </span>
                </div>
                <div className="space-y-2.5 max-h-72 overflow-y-auto">
                  {(data.recentFeedback || []).length === 0 ? (
                    <p className="text-xs text-[#D6C7AE]">
                      Customer 1-Tap ratings from order tracking will appear here live.
                    </p>
                  ) : (
                    data.recentFeedback?.map((fb) => (
                      <div
                        key={fb.id}
                        className="rounded-xl border border-[#D4AF37]/15 bg-[#14110E] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#FFF9ED]">
                            Order #{fb.orderNumber}
                            {fb.tableNumber ? ` • Table #${fb.tableNumber}` : ''}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#D4AF37]">
                              Taste {fb.tasteRating}★ • Service {fb.serviceRating}★
                            </span>
                            {(fb.tasteRating <= 3 || fb.serviceRating <= 3) &&
                              (fb.feedbackResolved ? (
                                <span className="rounded-md bg-[#28211A] px-2 py-0.5 text-[10px] font-semibold text-[#D6C7AE]">
                                  Resolved
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => markFeedbackResolved(fb.id)}
                                  className="rounded-md bg-[#D4AF37] px-2 py-0.5 text-[10px] font-bold text-[#14110E]"
                                >
                                  Resolve
                                </button>
                              ))}
                          </div>
                        </div>
                        {fb.feedbackComment && (
                          <p className="mt-1.5 text-[#D6C7AE]">&ldquo;{fb.feedbackComment}&rdquo;</p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
