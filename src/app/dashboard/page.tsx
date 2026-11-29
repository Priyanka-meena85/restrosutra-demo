'use client';

import { useEffect, useState } from 'react';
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
} from 'lucide-react';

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
    topDishes: Array<{ name: string; plates: number }>;
    fastestStaff: { name: string; avgServeMin: number; ordersHandled: number } | null;
    unbilledCount: number;
    lowStockCount: number;
    feedback?: { tasteAvg: number; serviceAvg: number; totalRatings: number };
  };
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
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/owner/dashboard')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setData(d);
      });
    return () => {
      active = false;
    };
  }, []);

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
          <div className="flex gap-2">
            <Link
              href="/branches"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#1E1914] px-4 py-2 text-xs font-semibold hover:border-[#D4AF37]"
            >
              Manage Branches <ArrowRight className="h-3.5 w-3.5 text-[#D4AF37]" />
            </Link>
            <Link
              href="/billing"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#E87A24] px-4 py-2 text-xs font-bold text-[#14110E]"
            >
              Z-Report &amp; Billing
            </Link>
          </div>
        </div>

        {!data && (
          <div className="mt-10 rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-8 text-center text-sm text-[#D6C7AE]">
            {status === 'unauthenticated' ? 'Redirecting to login...' : 'Loading Owner Dashboard...'}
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
                <div className="mt-2 flex gap-3 text-[11px] text-[#D6C7AE]">
                  <span>UPI: Rs {data.summary.upiSale.toLocaleString('en-IN')}</span>
                  <span>Cash: Rs {data.summary.cashSale.toLocaleString('en-IN')}</span>
                </div>
              </TiltMenuCard>

              <TiltMenuCard className="rounded-2xl border border-[#D4AF37]/25 bg-[#1E1914] p-5">
                <div className="flex items-center justify-between text-xs text-[#D6C7AE]">
                  <span>Top Selling Dish</span>
                  <TrendingUp className="h-4 w-4 text-emerald-400" />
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
                <div className="mt-1 text-xs text-emerald-400">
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
                <div className="mt-1 text-xs text-[#D6C7AE]">
                  {data.summary.unbilledCount} Unbilled • {data.summary.lowStockCount} Low Stock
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
                          ? 'border-[#E87A24]/50 bg-[#E87A24]/15 text-[#E87A24]'
                          : t.status === 'BILL_PENDING'
                          ? 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#D4AF37]'
                          : 'border-[#0B3D2E] bg-[#0B3D2E]/50 text-emerald-300'
                      }`}
                    >
                      <div className="font-bold">T{t.tableNumber}</div>
                      <div className="text-[9px]">{t.status}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
