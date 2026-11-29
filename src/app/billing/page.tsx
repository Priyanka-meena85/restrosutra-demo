'use client';

import { useEffect, useState, useCallback } from 'react';
import { Navbar } from '@/components/ui/Navbar';
import { useAuthGuard } from '@/components/auth/AuthGuard';
import { printGstBill } from '@/lib/print';
import { Receipt, IndianRupee, Split, Printer } from 'lucide-react';

interface ZReport {
  branchId: string;
  branchName: string;
  gstNumber: string | null;
  upiId: string | null;
  cashDrawer: number;
  totalSale: number;
  cashSale: number;
  upiSale: number;
  cardSale: number;
}

interface UnbilledOrder {
  id: string;
  orderNumber: number;
  totalAmount: number;
  status: string;
}

export default function BillingPage() {
  const { session } = useAuthGuard(['OWNER', 'BRANCH_MANAGER', 'WAITER', 'SUPER_ADMIN']);
  const canToggleRazorpay =
    session?.user?.role === 'OWNER' || session?.user?.role === 'SUPER_ADMIN';
  const [combinedTotal, setCombinedTotal] = useState(0);
  const [reports, setReports] = useState<ZReport[]>([]);
  const [unbilled, setUnbilled] = useState<UnbilledOrder[]>([]);
  const [razorpayMode, setRazorpayMode] = useState('test');
  const [toast, setToast] = useState('');

  const reload = useCallback(async () => {
    const res = await fetch('/api/owner/dashboard');
    if (res.ok) {
      const d = await res.json();
      setCombinedTotal(d.nightClosing?.combinedTotal || 0);
      setReports(d.nightClosing?.branchZReports || []);
      setUnbilled(d.unbilledOrders || []);
      setRazorpayMode(d.restaurant?.razorpayMode || 'test');
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/owner/dashboard')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setCombinedTotal(d.nightClosing?.combinedTotal || 0);
        setReports(d.nightClosing?.branchZReports || []);
        setUnbilled(d.unbilledOrders || []);
        setRazorpayMode(d.restaurant?.razorpayMode || 'test');
      });
    return () => {
      active = false;
    };
  }, []);

  const settleSingleMethod = async (order: UnbilledOrder, method: 'UPI' | 'CASH' | 'CARD') => {
    const res = await fetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: order.id,
        splits: [{ amount: order.totalAmount, method }],
        action: 'CONFIRM',
      }),
    });
    if (res.ok) {
      setToast(`Order #${order.orderNumber} settled via ${method}!`);
      reload();
    }
  };

  const toggleRazorpay = async () => {
    const nextMode = razorpayMode === 'live' ? 'test' : 'live';
    await fetch('/api/branches', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ razorpayMode: nextMode }),
    });
    setToast(`Razorpay switched to ${nextMode.toUpperCase()} mode`);
    reload();
  };

  const settleHalfSplit = async (order: UnbilledOrder) => {
    const half = Math.round((order.totalAmount / 2) * 100) / 100;
    const res = await fetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: order.id,
        splits: [
          { amount: half, method: 'UPI' },
          { amount: order.totalAmount - half, method: 'CASH' },
        ],
        action: 'CONFIRM',
      }),
    });
    if (res.ok) {
      setToast(`Order #${order.orderNumber} settled via 50/50 UPI + Cash Split!`);
      reload();
    }
  };

  return (
    <div className="min-h-screen bg-[#14110E] text-[#FFF9ED]">
      <Navbar title="Billing & Z-Reports" />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold gold-gradient-text">
              Billing, Split Payments &amp; Branch Z-Reports
            </h1>
            <p className="text-xs text-[#D6C7AE]">
              Separate GST, UPI ID &amp; Cash Drawer per branch + Combined Night Total
            </p>
          </div>
          {canToggleRazorpay && (
            <button
              onClick={toggleRazorpay}
              className={`rounded-xl border px-4 py-2 text-xs font-bold ${
                razorpayMode === 'live'
                  ? 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#FFF9ED]'
                  : 'border-[#D4AF37]/45 bg-[#D4AF37]/15 text-[#D4AF37]'
              }`}
            >
              Razorpay Mode: {razorpayMode.toUpperCase()}
            </button>
          )}
        </div>

        {toast && (
          <div className="rounded-xl bg-[#1E1914] px-4 py-2.5 text-xs font-semibold text-[#FFF9ED]">
            {toast}
          </div>
        )}

        <div className="rounded-3xl border border-[#D4AF37]/35 bg-[#1E1914] p-6">
          <div className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
            Combined Z-Report Total
          </div>
          <div className="font-display mt-1 text-4xl font-bold gold-gradient-text">
            Rs {combinedTotal.toLocaleString('en-IN')}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {reports.map((z) => (
            <div key={z.branchId} className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold">{z.branchName} Z-Report</h2>
                <span className="text-sm font-bold text-[#D4AF37]">
                  Rs {z.totalSale.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="mt-3 space-y-1.5 text-xs text-[#D6C7AE]">
                <div>GSTIN: {z.gstNumber || 'Not set'}</div>
                <div>UPI ID: {z.upiId || 'Not set'}</div>
                <div className="flex justify-between pt-2 text-[#FFF9ED]">
                  <span>UPI</span>
                  <span>Rs {z.upiSale.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-[#FFF9ED]">
                  <span>Cash (Drawer: Rs {z.cashDrawer.toLocaleString('en-IN')})</span>
                  <span>Rs {z.cashSale.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-[#FFF9ED]">
                  <span>Card</span>
                  <span>Rs {z.cardSale.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Unbilled Orders Split Settlement */}
        <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <Receipt className="h-5 w-5 text-[#D4AF37]" />
            Unbilled / Pending Settlement Orders ({unbilled.length})
          </h2>
          <div className="mt-3 space-y-2.5">
            {unbilled.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#14110E] p-3.5 text-xs"
              >
                <div>
                  <span className="font-bold text-[#D4AF37]">Order #{o.orderNumber}</span>
                  <span className="ml-2 text-[#D6C7AE]">({o.status})</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold flex items-center gap-1 mr-1">
                    <IndianRupee className="h-3.5 w-3.5" /> {o.totalAmount}
                  </span>
                  <button
                    onClick={() =>
                      printGstBill({
                        branchName: reports[0]?.branchName,
                        gstNumber: reports[0]?.gstNumber,
                        orderNumber: o.orderNumber,
                        totalAmount: o.totalAmount,
                      })
                    }
                    className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/30 px-2.5 py-1.5 font-semibold text-[#D4AF37]"
                  >
                    <Printer className="h-3.5 w-3.5" /> GST Bill
                  </button>
                  {(['UPI', 'CASH', 'CARD'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => settleSingleMethod(o, m)}
                      className="rounded-lg border border-[#D4AF37]/25 bg-[#1E1914] px-2.5 py-1.5 font-semibold text-[#FFF9ED] hover:border-[#D4AF37]"
                    >
                      {m}
                    </button>
                  ))}
                  <button
                    onClick={() => settleHalfSplit(o)}
                    className="flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 font-bold text-[#14110E]"
                  >
                    <Split className="h-3.5 w-3.5" /> 50/50 Split
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
