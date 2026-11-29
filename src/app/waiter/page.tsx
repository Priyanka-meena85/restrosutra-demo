'use client';

import { useEffect, useState } from 'react';
import { Navbar } from '@/components/ui/Navbar';
import { useAuthGuard } from '@/components/auth/AuthGuard';
import { useBranchRealtime } from '@/components/realtime/useBranchRealtime';
import { useToast } from '@/components/ui/Toast';
import {
  BellRing,
  Check,
  Receipt,
  IndianRupee,
  CalendarClock,
  Users,
  X,
  CheckSquare,
  Square,
  ClipboardList,
} from 'lucide-react';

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

interface PreOrderItem {
  menuItemId: string;
  name: string;
  quantity: number;
  price: number;
}

interface ReservationRecord {
  id: string;
  customerName: string;
  customerPhone: string;
  partySize: number;
  reservedFor: string;
  tableNumber: number | null;
  preOrderNotes: string | null;
  preOrderItems: PreOrderItem[] | null;
  status: string;
  branch?: { id: string; name: string; slug: string };
}

export default function WaiterPage() {
  const { session } = useAuthGuard(['WAITER', 'OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN']);
  const { showToast } = useToast();
  const [calls, setCalls] = useState<WaiterCall[]>([]);
  const [orders, setOrders] = useState<WaiterOrder[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [transferOrderId, setTransferOrderId] = useState<string | null>(null);
  const [targetTable, setTargetTable] = useState<string>('');
  const [seatResId, setSeatResId] = useState<string | null>(null);
  const [seatTableNum, setSeatTableNum] = useState<string>('');
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);

  const toggleSelectOrder = (id: string) => {
    setSelectedOrderIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => setSelectedOrderIds(new Set(orders.map((o) => o.id)));
  const clearSelection = () => setSelectedOrderIds(new Set());

  async function reloadData() {
    const [cRes, oRes, rRes] = await Promise.all([
      fetch('/api/waiter-call'),
      fetch('/api/orders?status=PLACED,ACCEPTED,PREPARING,READY'),
      fetch('/api/reservations'),
    ]);
    if (cRes.ok) {
      const d = await cRes.json();
      setCalls(d.calls || []);
    }
    if (oRes.ok) {
      const d = await oRes.json();
      setOrders(d.orders || []);
    }
    if (rRes.ok) {
      const d = await rRes.json();
      setReservations(d.reservations || []);
    }
  }

  const bulkGenerateBills = async () => {
    if (!selectedOrderIds.size) return;
    setBulkLoading(true);
    const count = selectedOrderIds.size;
    await Promise.all(
      [...selectedOrderIds].map((id) =>
        fetch(`/api/orders/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ generateBill: true }),
        })
      )
    );
    setBulkLoading(false);
    clearSelection();
    showToast(`Bills generated for ${count} orders`);
    reloadData();
  };

  const bulkSettleCash = async () => {
    if (!selectedOrderIds.size) return;
    setBulkLoading(true);
    const selectedOrders = orders.filter((o) => selectedOrderIds.has(o.id));
    await Promise.all(
      selectedOrders.map((o) =>
        fetch('/api/payments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: o.id,
            splits: [{ amount: o.totalAmount, method: 'CASH' }],
            action: 'CONFIRM',
          }),
        })
      )
    );
    setBulkLoading(false);
    clearSelection();
    showToast(`${selectedOrders.length} orders settled in Cash`);
    reloadData();
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/waiter-call').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/orders?status=PLACED,ACCEPTED,PREPARING,READY').then((r) =>
        r.ok ? r.json() : null
      ),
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

  const acknowledgeCall = async (callId: string) => {
    await fetch('/api/waiter-call', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callId }),
    });
    showToast('Waiter call acknowledged');
    reloadData();
  };

  const generateBill = async (orderId: string) => {
    await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ generateBill: true }),
    });
    showToast('Bill generated');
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
    showToast(`Order #${order.orderNumber} settled in Cash`);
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
      showToast(`Moved to Table #${num}`);
      reloadData();
    }
  };

  const updateReservation = async (
    id: string,
    status: 'CONFIRMED' | 'SEATED' | 'CANCELLED',
    tableNumber?: number
  ) => {
    const res = await fetch(`/api/reservations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status,
        ...(tableNumber ? { tableNumber } : {}),
      }),
    });
    if (res.ok) {
      setSeatResId(null);
      setSeatTableNum('');
      showToast(`Reservation marked ${status.toLowerCase()}`);
      reloadData();
    } else {
      showToast('Failed to update reservation', 'error');
    }
  };

  const activeReservations = reservations.filter(
    (r) => r.status !== 'CANCELLED' && r.status !== 'COMPLETED'
  );

  return (
    <div className="min-h-screen bg-[#14110E] text-[#FFF9ED]">
      <Navbar title="Waiter Station" />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <h1 className="font-display text-2xl font-bold gold-gradient-text">
          Welcome, {session?.user?.name || 'Waiter'}
        </h1>
        <p className="text-xs text-[#D6C7AE]">
          Live table alerts, table-side billing &amp; reservations
        </p>

        {/* ── Waiter Bulayein Alerts ─────────────────────────────── */}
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
                    type="button"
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

        {/* ── Active Table Orders ────────────────────────────────── */}
        <section className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#D6C7AE]">
              <ClipboardList className="h-4 w-4 text-[#D4AF37]" />
              Active Orders ({orders.length})
            </h2>

            {/* Bulk action toolbar */}
            {orders.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {selectedOrderIds.size === 0 ? (
                  <button
                    type="button"
                    onClick={selectAll}
                    className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/30 bg-[#1E1914] px-3 py-1.5 text-xs font-semibold text-[#D6C7AE] hover:border-[#D4AF37]"
                  >
                    <CheckSquare className="h-3.5 w-3.5 text-[#D4AF37]" /> Select All
                  </button>
                ) : (
                  <>
                    <span className="text-xs font-bold text-[#D4AF37]">
                      {selectedOrderIds.size} selected
                    </span>
                    <button
                      type="button"
                      onClick={bulkGenerateBills}
                      disabled={bulkLoading}
                      className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#28211A] px-3 py-1.5 text-xs font-bold hover:border-[#D4AF37]"
                    >
                      <Receipt className="h-3.5 w-3.5 text-[#D4AF37]" />
                      {bulkLoading ? '...' : 'Bill All'}
                    </button>
                    <button
                      type="button"
                      onClick={bulkSettleCash}
                      disabled={bulkLoading}
                      className="flex items-center gap-1 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-bold text-[#14110E]"
                    >
                      <IndianRupee className="h-3.5 w-3.5" />
                      {bulkLoading ? '...' : 'Settle All Cash'}
                    </button>
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="rounded-lg border border-[#D4AF37]/20 px-2.5 py-1.5 text-xs text-[#D6C7AE]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {orders.map((o) => (
              <div
                key={o.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 transition ${
                  selectedOrderIds.has(o.id)
                    ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                    : 'border-[#D9A441]/15 bg-[#1E1914]'
                }`}
              >
                {/* Left: checkbox + order info */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleSelectOrder(o.id)}
                    className="text-[#D4AF37]"
                    aria-label={selectedOrderIds.has(o.id) ? 'Deselect order' : 'Select order'}
                  >
                    {selectedOrderIds.has(o.id) ? (
                      <CheckSquare className="h-4 w-4" />
                    ) : (
                      <Square className="h-4 w-4 opacity-50" />
                    )}
                  </button>
                  <div>
                    <div className="text-xs font-bold text-[#F3C669]">
                      {o.tableNumber ? `Table #${o.tableNumber}` : o.orderType} &bull; {o.status}
                    </div>
                    <div className="font-display text-lg font-bold">
                      Order #{o.orderNumber} &mdash; Rs {o.totalAmount}
                    </div>
                  </div>
                </div>

                {/* Right: action buttons */}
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
                        type="button"
                        onClick={() => transferTable(o.id)}
                        className="rounded-lg bg-[#D4AF37] px-2.5 py-1.5 text-xs font-bold text-[#14110E]"
                      >
                        Move
                      </button>
                      <button
                        type="button"
                        onClick={() => setTransferOrderId(null)}
                        className="rounded-lg border border-[#D4AF37]/20 px-2 py-1.5 text-xs text-[#D6C7AE]"
                      >
                        &#10005;
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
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
                      type="button"
                      onClick={() => generateBill(o.id)}
                      className="flex items-center gap-1 rounded-xl border border-[#D9A441]/25 bg-[#28211A] px-3 py-2 text-xs font-bold hover:border-[#D9A441]"
                    >
                      <Receipt className="h-3.5 w-3.5 text-[#D9A441]" /> Bill
                    </button>
                  )}

                  <button
                    type="button"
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

        {/* ── Upcoming Reservations ──────────────────────────────── */}
        <section className="mt-8">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#D4AF37]">
            <CalendarClock className="h-4 w-4" />
            Upcoming Reservations ({activeReservations.length})
          </h2>
          {activeReservations.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-[#D4AF37]/15 bg-[#1E1914] p-5 text-sm text-[#D6C7AE]">
              No active table reservations right now.
            </div>
          ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {activeReservations.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[#D4AF37]/25 bg-[#1E1914] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-display text-lg font-bold text-[#FFF9ED]">
                        {r.customerName}
                      </div>
                      <span className="rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#D4AF37]">
                        {r.status}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#D6C7AE]">
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-[#D4AF37]" />
                        {r.partySize} guests
                      </span>
                      <span>
                        {new Date(r.reservedFor).toLocaleString([], {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </span>
                      {r.tableNumber && (
                        <span className="font-semibold text-[#D4AF37]">
                          Table #{r.tableNumber}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-[#D6C7AE]/80">
                      Phone: {r.customerPhone}
                    </div>
                    {Array.isArray(r.preOrderItems) && r.preOrderItems.length > 0 && (
                      <div className="mt-2 rounded-xl border border-[#D4AF37]/15 bg-[#14110E] p-2.5 text-[11px] text-[#D6C7AE]">
                        <span className="font-bold text-[#D4AF37]">Pre-order: </span>
                        {r.preOrderItems.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                      </div>
                    )}
                    {r.preOrderNotes && (
                      <div className="mt-1.5 text-[11px] italic text-[#D6C7AE]">
                        &ldquo;{r.preOrderNotes}&rdquo;
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-[#D4AF37]/15 pt-3">
                    {r.status === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() => updateReservation(r.id, 'CONFIRMED')}
                        className="flex items-center gap-1 rounded-xl border border-[#D4AF37]/40 bg-[#28211A] px-3 py-1.5 text-xs font-bold text-[#FFF9ED] hover:border-[#D4AF37]"
                      >
                        <Check className="h-3.5 w-3.5 text-[#D4AF37]" /> Confirm
                      </button>
                    )}

                    {r.status !== 'SEATED' &&
                      (seatResId === r.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="1"
                            max="200"
                            value={seatTableNum}
                            onChange={(e) => setSeatTableNum(e.target.value)}
                            placeholder="T#"
                            className="w-14 rounded-lg border border-[#D4AF37]/40 bg-[#14110E] px-2 py-1 text-xs outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateReservation(
                                r.id,
                                'SEATED',
                                parseInt(seatTableNum, 10) || r.tableNumber || undefined
                              )
                            }
                            className="rounded-lg bg-[#D4AF37] px-2.5 py-1 text-xs font-bold text-[#14110E]"
                          >
                            Seat
                          </button>
                          <button
                            type="button"
                            onClick={() => setSeatResId(null)}
                            className="rounded-lg border border-[#D4AF37]/20 px-2 py-1 text-xs text-[#D6C7AE]"
                          >
                            &#10005;
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSeatResId(r.id);
                            setSeatTableNum(r.tableNumber ? String(r.tableNumber) : '1');
                          }}
                          className="rounded-xl bg-[#D4AF37] px-3 py-1.5 text-xs font-bold text-[#14110E]"
                        >
                          Seat Guests
                        </button>
                      ))}

                    <button
                      type="button"
                      onClick={() => updateReservation(r.id, 'CANCELLED')}
                      className="ml-auto flex items-center gap-1 rounded-xl border border-[#D4AF37]/15 bg-[#14110E] px-2.5 py-1.5 text-xs font-semibold text-[#D6C7AE] hover:border-[#D4AF37]/50"
                    >
                      <X className="h-3.5 w-3.5" /> Cancel
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
