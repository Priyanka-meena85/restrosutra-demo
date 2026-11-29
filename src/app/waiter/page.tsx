'use client';

import { useEffect, useState, useCallback } from 'react';
import { Navbar } from '@/components/ui/Navbar';
import { useAuthGuard } from '@/components/auth/AuthGuard';
import { useBranchRealtime } from '@/components/realtime/useBranchRealtime';
import { BellRing, Check, Receipt, IndianRupee } from 'lucide-react';

interface WaiterCall {
  id: string;
  tableNumber: number;
  status: string;
  createdAt: string;
}

interface WaiterOrder {
  id: string;
  orderNumber: number;
  tableNumber: number | null;
  orderType: string;
  status: string;
  totalAmount: number;
  billGenerated: boolean;
}

export default function WaiterPage() {
  const { session } = useAuthGuard(['WAITER', 'OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN']);
  const [calls, setCalls] = useState<WaiterCall[]>([]);
  const [orders, setOrders] = useState<WaiterOrder[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [transferOrderId, setTransferOrderId] = useState<string | null>(null);
  const [targetTable, setTargetTable] = useState<string>('');

  const reloadData = useCallback(async () => {
    const [cRes, oRes, rRes] = await Promise.all([
      fetch('/api/waiter-call'),
      fetch('/api/orders?status=PLACED,ACCEPTED,PREPARING,READY'),
      fetch('/api/reservations'),
    ]);
    if (cRes.ok) {
      const cData = await cRes.json();
      setCalls(cData.calls || []);
    }
    if (oRes.ok) {
      const oData = await oRes.json();
      setOrders(oData.orders || []);
    }
    if (rRes.ok) {
      const rData = await rRes.json();
      setReservations(rData.reservations || []);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/waiter-call').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/orders?status=PLACED,ACCEPTED,PREPARING,READY').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/reservations').then((r) => (r.ok ? r.json() : null)),
    ]).then(([cData, oData, rData]) => {
      if (!active) return;
      if (cData) setCalls(cData.calls || []);
      if (oData) setOrders(oData.orders || []);
      if (rData) setReservations(rData.reservations || []);
    });
    return () => {
      active = false;
    };
  }, []);

  useBranchRealtime(session?.user?.branchId, (eventType) => {
    if (
      eventType.startsWith('waiter.') ||
      eventType.startsWith('order.') ||
      eventType.startsWith('reservation.') ||
      eventType === 'poll.sync'
    ) {
      reloadData();
    }
  });
  const { session } = useAuthGuard(['WAITER', 'OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN']);
  const [calls, setCalls] = useState<WaiterCall[]>([]);
  const [orders, setOrders] = useState<WaiterOrder[]>([]);
  const [transferOrderId, setTransferOrderId] = useState<string | null>(null);
  const [targetTable, setTargetTable] = useState<string>('');

  const reloadData = useCallback(async () => {
    const [cRes, oRes] = await Promise.all([
      fetch('/api/waiter-call'),
      fetch('/api/orders?status=PLACED,ACCEPTED,PREPARING,READY'),
    ]);
    if (cRes.ok) {
      const cData = await cRes.json();
      setCalls(cData.calls || []);
    }
    if (oRes.ok) {
      const oData = await oRes.json();
      setOrders(oData.orders || []);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/waiter-call').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/orders?status=PLACED,ACCEPTED,PREPARING,READY').then((r) => (r.ok ? r.json() : null)),
    ]).then(([cData, oData]) => {
      if (!active) return;
      if (cData) setCalls(cData.calls || []);
      if (oData) setOrders(oData.orders || []);
    });
    return () => {
      active = false;
    };
  }, []);

  useBranchRealtime(session?.user?.branchId, (eventType) => {
    if (
      eventType.startsWith('waiter.') ||
      eventType.startsWith('order.') ||
      eventType === 'poll.sync'
    ) {
      reloadData();
    }
  });

  const acknowledgeCall = async (callId: string) => {
    await fetch('/api/waiter-call', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callId }),
    });
    reloadData();
  };

  const generateBill = async (orderId: string) => {
    await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ generateBill: true }),
    });
    reloadData();
  };

  const settleCash = async (order: WaiterOrder) => {
    await fetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: order.id,
        splits: [{ amount: order.totalAmount, method: 'CASH' }],
        action: 'CONFIRM',
      }),
    });
    reloadData();
  };

  const transferTable = async (orderId: string) => {
    const num = parseInt(targetTable, 10);
    if (!num || num < 1) return;
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tableNumber: num }),
    });
    if (res.ok) {
      setTransferOrderId(null);
      setTargetTable('');
      reloadData();
    }
  };

  return (
    <div className="min-h-screen bg-[#14110E] text-[#FFF9ED]">
      <Navbar title="Waiter Station" />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <h1 className="font-display text-2xl font-bold gold-gradient-text">
          Welcome, {session?.user?.name || 'Waiter'}
        </h1>
        <p className="text-xs text-[#D6C7AE]">Live table alerts &amp; table-side billing</p>

        {/* Waiter Bulayein Alerts */}
        <section className="mt-6">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#F3C669]">
            <BellRing className="h-4 w-4" />
            Table Alerts ({calls.length})
          </h2>
          {calls.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-[#D9A441]/15 bg-[#1E1914] p-5 text-sm text-[#D6C7AE]">
              No pending waiter calls right now.
            </div>
          ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {calls.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-2xl border-2 border-[#D9A441] bg-[#D9A441]/15 p-4"
                >
                  <div>
                    <div className="font-display text-xl font-bold">Table #{c.tableNumber}</div>
                    <div className="text-xs text-[#FFF9ED]/80">Customer tapped Waiter Bulayein</div>
                  </div>
                  <button
                    onClick={() => acknowledgeCall(c.id)}
                    className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F3C669] to-[#D9A441] px-4 py-2.5 text-xs font-bold text-[#14110E]"
                  >
                    <Check className="h-4 w-4" /> On My Way
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Active Table Orders */}
        {/* Reservations Section */}
        <section className=\"mt-8\">
          <h2 className=\"text-sm font-bold uppercase tracking-wider text-[#D6C7AE]\">
            Upcoming Reservations ({reservations.length})
          </h2>
          <div className=\"mt-3 grid gap-3 sm:grid-cols-2\">
            {reservations.map((r) => (
              <div
                key={r.id}
                className=\"flex flex-col justify-between rounded-2xl border border-[#D9A441]/15 bg-[#1E1914] p-4\"
              >
                <div className=\"mb-2\">
                  <div className=\"font-display text-xl font-bold\">{r.customerName}</div>
                  <div className=\"text-xs text-[#FFF9ED]/80\">Phone: {r.customerPhone}</div>
                </div>
                <div className=\"text-xs\">
                  Party of {r.partySize} • {new Date(r.reservedFor).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                </div>
                {r.tableNumber && (
                  <div className=\"mt-1 text-xs text-[#D6C7AE]\">Table #{r.tableNumber}</div>
                )}
              </div>
            ))}
          </div>
        </section>
        <section className="mt-8">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#D6C7AE]">
            Active Orders ({orders.length})
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {orders.map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between rounded-2xl border border-[#D9A441]/15 bg-[#1E1914] p-4"
              >
                <div>
                  <div className="text-xs font-bold text-[#F3C669]">
                    {o.tableNumber ? `Table #${o.tableNumber}` : o.orderType} • {o.status}
                  </div>
                  <div className="font-display text-lg font-bold">
                    Order #{o.orderNumber} — Rs {o.totalAmount}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {transferOrderId === o.id ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min="1"
                        max="200"
                        value={targetTable}
                        onChange={(e) => setTargetTable(e.target.value)}
                        placeholder="T#"
                        className="w-14 rounded-lg border border-[#D4AF37]/40 bg-[#14110E] px-2 py-1.5 text-xs outline-none"
                      />
                      <button
                        onClick={() => transferTable(o.id)}
                        className="rounded-lg bg-[#D4AF37] px-2.5 py-1.5 text-xs font-bold text-[#14110E]"
                      >
                        Move
                      </button>
                      <button
                        onClick={() => setTransferOrderId(null)}
                        className="rounded-lg border border-[#D4AF37]/20 px-2 py-1.5 text-xs text-[#D6C7AE]"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setTransferOrderId(o.id);
                        setTargetTable(String((o.tableNumber || 1) + 1));
                      }}
                      className="rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-2.5 py-2 text-xs font-semibold text-[#D6C7AE] hover:border-[#D4AF37]"
                    >
                      Move Table
                    </button>
                  )}
                  {!o.billGenerated && (
                    <button
                      onClick={() => generateBill(o.id)}
                      className="flex items-center gap-1 rounded-xl border border-[#D9A441]/25 bg-[#28211A] px-3 py-2 text-xs font-bold hover:border-[#D9A441]"
                    >
                      <Receipt className="h-3.5 w-3.5 text-[#D9A441]" /> Bill
                    </button>
                  )}
                  <button
                    onClick={() => settleCash(o)}
                    className="flex items-center gap-1 rounded-xl bg-[#28211A] px-3 py-2 text-xs font-bold text-[#FFF9ED]"
                  >
                    <IndianRupee className="h-3.5 w-3.5" /> Settle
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
