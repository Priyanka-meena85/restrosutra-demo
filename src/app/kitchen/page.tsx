'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Navbar } from '@/components/ui/Navbar';
import { useAuthGuard } from '@/components/auth/AuthGuard';
import { useBranchRealtime } from '@/components/realtime/useBranchRealtime';
import { printThermalKot } from '@/lib/print';
import { Volume2, AlertTriangle, CheckCircle2, Flame, Clock, Receipt, Package, Printer } from 'lucide-react';

interface KdsOrder {
  id: string;
  orderNumber: number;
  branchId: string;
  tableNumber: number | null;
  orderType: string;
  status: 'PLACED' | 'ACCEPTED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';
  totalAmount: number;
  billGenerated: boolean;
  createdAt: string;
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    customizations?: Array<{ name: string }> | null;
  }>;
}

interface StockAlert {
  id: string;
  name: string;
  quantity: number;
  minThreshold: number;
  unit: string;
}

export default function KitchenPage() {
  const { session, status } = useAuthGuard(['KITCHEN_STAFF', 'OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN']);
  const [orders, setOrders] = useState<KdsOrder[]>([]);
  const [lowStock, setLowStock] = useState<StockAlert[]>([]);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const playChime = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.22);
    } catch {
      // Browser autoplay restriction
    }
  }, [soundEnabled]);

  const reloadAll = useCallback(async () => {
    const [oRes, sRes] = await Promise.all([
      fetch('/api/orders?status=PLACED,ACCEPTED,PREPARING,READY'),
      fetch('/api/stock'),
    ]);
    if (oRes.ok) {
      const d = await oRes.json();
      setOrders(d.orders || []);
    }
    if (sRes.ok) {
      const s = await sRes.json();
      const alerts = (s.stockItems || []).filter(
        (i: StockAlert) => i.quantity < i.minThreshold
      );
      setLowStock(alerts);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/orders?status=PLACED,ACCEPTED,PREPARING,READY').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/stock').then((r) => (r.ok ? r.json() : null)),
    ]).then(([oData, sData]) => {
      if (!active) return;
      if (oData) setOrders(oData.orders || []);
      if (sData) {
        setLowStock(
          (sData.stockItems || []).filter((i: StockAlert) => i.quantity < i.minThreshold)
        );
      }
    });

    const timer = setInterval(() => setNowTick(Date.now()), 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  useBranchRealtime(session?.user?.branchId, (eventType) => {
    if (eventType === 'order.created') {
      playChime();
      reloadAll();
    } else if (
      eventType === 'order.updated' ||
      eventType === 'stock.alert' ||
      eventType === 'poll.sync'
    ) {
      reloadAll();
    }
  });

  const updateStatus = async (orderId: string, status: string, generateBill = false) => {
    setErrorMsg('');
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, generateBill }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'Failed to update order');
      return;
    }
    reloadAll();
  };

  return (
    <div className="min-h-screen bg-[#14110E] text-[#FFF9ED]">
      <Navbar title="Kitchen Display (KDS)" />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold gold-gradient-text">Live Kitchen Queue</h1>
            <p className="text-xs text-[#D6C7AE]">
              Dine-In, Delivery &amp; WhatsApp orders • Cards glow RED &amp; shake after 15 mins
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold ${
                soundEnabled
                  ? 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#D4AF37]'
                  : 'border-[#D4AF37]/15 bg-[#1E1914] text-[#D6C7AE]'
              }`}
            >
              <Volume2 className="h-4 w-4" />
              Sound {soundEnabled ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={reloadAll}
              className="rounded-xl border border-[#D4AF37]/25 bg-[#28211A] px-4 py-2 text-xs font-semibold hover:border-[#D4AF37]"
            >
              Refresh
            </button>
          </div>
        </div>

        {/* Low Stock Alert Banner */}
        {lowStock.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
            <Package className="h-4 w-4 text-amber-400" />
            <span className="font-bold">Low Stock Alert:</span>
            {lowStock.map((s) => (
              <span key={s.id} className="rounded-lg bg-black/40 px-2.5 py-1 font-semibold">
                {s.name}: {s.quantity} {s.unit} (&lt; {s.minThreshold} {s.unit})
              </span>
            ))}
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/15 p-3 text-sm text-red-200">
            <AlertTriangle className="h-4 w-4" />
            {errorMsg}
          </div>
        )}

        {status !== 'authenticated' && (
          <div className="mt-6 rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-6 text-center text-sm text-[#D6C7AE]">
            {status === 'unauthenticated' ? 'Redirecting to login...' : 'Loading Kitchen Display...'}
          </div>
        )}

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {orders.map((order) => {
            const elapsedMin = Math.floor((nowTick - new Date(order.createdAt).getTime()) / 60000);
            const isLate = elapsedMin > 15;

            return (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, rotateY: -20, scale: 0.96 }}
                animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                transition={{ duration: 0.35 }}
                className={`flex flex-col justify-between rounded-2xl border-2 p-5 ${
                  isLate
                    ? 'animate-late-shake border-red-500 bg-red-950/35 shadow-[0_0_25px_rgba(239,68,68,0.3)]'
                    : 'border-[#D4AF37]/25 bg-[#1E1914]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                        {order.orderType} {order.tableNumber ? `• Table #${order.tableNumber}` : ''}
                      </span>
                      <h2 className="font-display text-2xl font-bold">Order #{order.orderNumber}</h2>
                    </div>
                    <div
                      className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                        isLate ? 'bg-red-500 text-white animate-pulse' : 'bg-[#28211A] text-[#FFF9ED]'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      {elapsedMin}m {isLate && 'LATE'}
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-[#D4AF37]/15 pt-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="text-sm">
                        <span className="font-bold text-[#D4AF37]">{item.quantity}x</span>{' '}
                        <span className="font-semibold">{item.name}</span>
                        {Array.isArray(item.customizations) && item.customizations.length > 0 && (
                          <div className="pl-5 text-xs text-[#D6C7AE]">
                            → {item.customizations.map((c) => c.name).join(', ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 space-y-2 border-t border-[#D4AF37]/15 pt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#D6C7AE]">Status: {order.status}</span>
                    <span
                      className={`flex items-center gap-1 font-semibold ${
                        order.billGenerated ? 'text-emerald-400' : 'text-[#D4AF37]'
                      }`}
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      {order.billGenerated ? 'Bill Generated' : 'Unbilled'}
                      <button
                        type="button"
                        onClick={() => printThermalKot(order)}
                        className="mb-1 flex items-center gap-1 rounded-md border border-[#D4AF37]/30 px-2 py-0.5 text-[11px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37]/10"
                      >
                        <Printer className="h-3 w-3" /> Print KOT
                      </button>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {order.status === 'PLACED' && (
                      <button
                        onClick={() => updateStatus(order.id, 'ACCEPTED')}
                        className="col-span-2 rounded-xl bg-[#E87A24] py-3.5 text-sm font-bold text-[#14110E]"
                      >
                        Accept Order
                      </button>
                    )}
                    {(order.status === 'ACCEPTED' || order.status === 'PLACED') && (
                      <button
                        onClick={() => updateStatus(order.id, 'PREPARING')}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 py-3.5 text-xs font-bold text-[#D4AF37]"
                      >
                        <Flame className="h-4 w-4" /> Preparing
                      </button>
                    )}
                    {order.status === 'PREPARING' && (
                      <button
                        onClick={() => updateStatus(order.id, 'READY')}
                        className="col-span-2 rounded-xl bg-[#0B3D2E] py-3.5 text-sm font-bold text-emerald-200"
                      >
                        Mark READY
                      </button>
                    )}
                    {order.status === 'READY' && (
                      <button
                        onClick={() => updateStatus(order.id, 'COMPLETED', !order.billGenerated)}
                        className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {order.billGenerated ? 'Complete Order' : 'Generate Bill & Complete'}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
