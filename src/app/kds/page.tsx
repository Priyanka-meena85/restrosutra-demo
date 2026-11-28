'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { Navbar } from '@/components/ui/Navbar';
import { Volume2, AlertTriangle, CheckCircle2, Flame, Clock, Receipt } from 'lucide-react';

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
  branch?: { name: string };
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    customizations?: Array<{ name: string }> | null;
  }>;
}

export default function KdsPage() {
  const { data: session } = useSession();
  const [orders, setOrders] = useState<KdsOrder[]>([]);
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
      // Browser autoplay restriction before interaction
    }
  }, [soundEnabled]);

  const reloadOrders = useCallback(async () => {
    const res = await fetch('/api/orders?status=PLACED,ACCEPTED,PREPARING,READY');
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/orders?status=PLACED,ACCEPTED,PREPARING,READY')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setOrders(data.orders || []);
      });
    const timer = setInterval(() => setNowTick(Date.now()), 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const branchId = session?.user?.branchId;
    if (!branchId) return;
    const es = new EventSource(`/api/realtime/stream?branchId=${branchId}`);
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'order.created') {
          playChime();
          reloadOrders();
        } else if (msg.type === 'order.updated') {
          reloadOrders();
        }
      } catch {
        // Heartbeat
      }
    };
    return () => es.close();
  }, [session?.user?.branchId, reloadOrders, playChime]);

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
    reloadOrders();
  };

  return (
    <div className="min-h-screen bg-[#14110E] text-[#FFF9ED]">
      <Navbar title="Kitchen Display System (KDS)" />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold gold-gradient-text">Live Kitchen Queue</h1>
            <p className="text-xs text-[#D6C7AE]">
              Auto-updates in real-time • Cards turn RED after 15 mins
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold ${
                soundEnabled
                  ? 'border-[#D9A441]/50 bg-[#D9A441]/15 text-[#F3C669]'
                  : 'border-[#D9A441]/15 bg-[#1E1914] text-[#D6C7AE]'
              }`}
            >
              <Volume2 className="h-4 w-4" />
              Sound {soundEnabled ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={reloadOrders}
              className="rounded-xl border border-[#D9A441]/20 bg-[#28211A] px-4 py-2 text-xs font-semibold hover:border-[#D9A441]"
            >
              Refresh
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/15 p-3 text-sm text-red-200">
            <AlertTriangle className="h-4 w-4" />
            {errorMsg}
          </div>
        )}

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {orders.map((order) => {
            const elapsedMin = Math.floor((nowTick - new Date(order.createdAt).getTime()) / 60000);
            const isLate = elapsedMin > 15;

            return (
              <div
                key={order.id}
                className={`flex flex-col justify-between rounded-2xl border-2 p-5 transition ${
                  isLate
                    ? 'border-red-500 bg-red-950/30 shadow-lg shadow-red-950/30'
                    : 'border-[#D9A441]/20 bg-[#1E1914]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#F3C669]">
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

                  <div className="mt-4 space-y-2 border-t border-[#D9A441]/15 pt-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="text-sm">
                        <span className="font-bold text-[#F3C669]">{item.quantity}x</span>{' '}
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

                <div className="mt-5 space-y-2 border-t border-[#D9A441]/15 pt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#D6C7AE]">Status: {order.status}</span>
                    <span
                      className={`flex items-center gap-1 font-semibold ${
                        order.billGenerated ? 'text-emerald-400' : 'text-[#F3C669]'
                      }`}
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      {order.billGenerated ? 'Bill Generated' : 'Unbilled'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {order.status === 'PLACED' && (
                      <button
                        onClick={() => updateStatus(order.id, 'ACCEPTED')}
                        className="col-span-2 rounded-xl bg-gradient-to-r from-[#F3C669] to-[#D9A441] py-3 text-sm font-bold text-[#14110E]"
                      >
                        Accept Order
                      </button>
                    )}
                    {(order.status === 'ACCEPTED' || order.status === 'PLACED') && (
                      <button
                        onClick={() => updateStatus(order.id, 'PREPARING')}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D9A441]/40 bg-[#D9A441]/15 py-3 text-xs font-bold text-[#F3C669]"
                      >
                        <Flame className="h-4 w-4" /> Preparing
                      </button>
                    )}
                    {order.status === 'PREPARING' && (
                      <button
                        onClick={() => updateStatus(order.id, 'READY')}
                        className="col-span-2 rounded-xl bg-[#1E4D3B] py-3 text-sm font-bold text-emerald-200"
                      >
                        Mark READY
                      </button>
                    )}
                    {order.status === 'READY' && (
                      <button
                        onClick={() => updateStatus(order.id, 'COMPLETED', !order.billGenerated)}
                        className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {order.billGenerated ? 'Complete Order' : 'Generate Bill & Complete'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
