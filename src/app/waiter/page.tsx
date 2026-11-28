'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { Navbar } from '@/components/ui/Navbar';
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
  const { data: session } = useSession();
  const [calls, setCalls] = useState<WaiterCall[]>([]);
  const [orders, setOrders] = useState<WaiterOrder[]>([]);

  const loadData = useCallback(async () => {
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
    loadData();
  }, [loadData]);

  useEffect(() => {
    const branchId = session?.user?.branchId;
    if (!branchId) return;
    const es = new EventSource(`/api/realtime/stream?branchId=${branchId}`);
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type?.startsWith('waiter.') || msg.type?.startsWith('order.')) {
          loadData();
        }
      } catch {
        // Ignore
      }
    };
    return () => es.close();
  }, [session?.user?.branchId, loadData]);

  const acknowledgeCall = async (callId: string) => {
    await fetch('/api/waiter-call', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callId }),
    });
    loadData();
  };

  const generateBill = async (orderId: string) => {
    await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ generateBill: true }),
    });
    loadData();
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
    loadData();
  };

  return (
    <div className="min-h-screen bg-[#120E0C] text-[#FBF5EC]">
      <Navbar title="Waiter Station" />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <h1 className="font-display text-2xl font-bold">
          Welcome, {session?.user?.name || 'Waiter'}
        </h1>
        <p className="text-xs text-[#B8A99A]">Live table alerts &amp; table-side billing</p>

        {/* Waiter Bulayein Alerts */}
        <section className="mt-6">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#E87A24]">
            <BellRing className="h-4 w-4" />
            Table Alerts ({calls.length})
          </h2>
          {calls.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-[#FBF5EC]/10 bg-[#1C1512] p-5 text-sm text-[#B8A99A]">
              No pending waiter calls right now.
            </div>
          ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {calls.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-2xl border-2 border-[#E87A24] bg-[#E87A24]/15 p-4"
                >
                  <div>
                    <div className="font-display text-xl font-bold">Table #{c.tableNumber}</div>
                    <div className="text-xs text-[#FBF5EC]/80">Customer tapped Waiter Bulayein</div>
                  </div>
                  <button
                    onClick={() => acknowledgeCall(c.id)}
                    className="flex items-center gap-1.5 rounded-xl bg-[#E87A24] px-4 py-2.5 text-xs font-bold text-[#120E0C]"
                  >
                    <Check className="h-4 w-4" /> On My Way
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Active Table Orders */}
        <section className="mt-8">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#B8A99A]">
            Active Orders ({orders.length})
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {orders.map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between rounded-2xl border border-[#FBF5EC]/10 bg-[#1C1512] p-4"
              >
                <div>
                  <div className="text-xs font-bold text-[#E87A24]">
                    {o.tableNumber ? `Table #${o.tableNumber}` : o.orderType} • {o.status}
                  </div>
                  <div className="font-display text-lg font-bold">
                    Order #{o.orderNumber} — Rs {o.totalAmount}
                  </div>
                </div>
                <div className="flex gap-2">
                  {!o.billGenerated && (
                    <button
                      onClick={() => generateBill(o.id)}
                      className="flex items-center gap-1 rounded-xl bg-[#271E19] px-3 py-2 text-xs font-bold hover:border-[#E87A24] border border-[#FBF5EC]/15"
                    >
                      <Receipt className="h-3.5 w-3.5 text-[#E87A24]" /> Bill
                    </button>
                  )}
                  <button
                    onClick={() => settleCash(o)}
                    className="flex items-center gap-1 rounded-xl bg-[#1E4D3B] px-3 py-2 text-xs font-bold text-emerald-200"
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
