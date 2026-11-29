'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, Clock, Users, Utensils, CheckCircle2, Phone, Plus, Minus } from 'lucide-react';
import { trackEvent } from '@/components/Analytics';

interface BranchOption {
  id: string;
  name: string;
  slug: string;
  address: string;
  tables: Array<{ tableNumber: number; capacity: number }>;
  restaurant: {
    id: string;
    name: string;
    menus: Array<{
      items: Array<{ id: string; name: string; price: number; category: string; isVeg: boolean }>;
    }>;
  };
}

interface ReservationRecord {
  id: string;
  customerName: string;
  customerPhone: string;
  partySize: number;
  reservedFor: string;
  tableNumber: number | null;
  preOrderNotes: string | null;
  preOrderItems: Array<{ name: string; quantity: number; price: number }> | null;
  status: string;
  branch: { id: string; name: string; slug: string };
}

function defaultDateTimeLocal(): string {
  const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

export default function ReserveTablePage() {
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [branchId, setBranchId] = useState('');
  const [reservedFor, setReservedFor] = useState(() => defaultDateTimeLocal());
  const [partySize, setPartySize] = useState(4);
  const [tableNumber, setTableNumber] = useState<string>('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState<string>(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('restoLoyaltyPhone') || '';
    return '';
  });
  const [preOrderNotes, setPreOrderNotes] = useState('');
  const [preOrderMap, setPreOrderMap] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<ReservationRecord | null>(null);

  const [lookupPhone, setLookupPhone] = useState<string>(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('restoLoyaltyPhone') || '';
    return '';
  });
  const [myReservations, setMyReservations] = useState<ReservationRecord[]>([]);

  useEffect(() => {
    fetch('/api/reservations?publicMeta=true')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.branches?.length) {
          setBranches(d.branches);
          setBranchId(d.branches[0].id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!lookupPhone || lookupPhone.length < 10) return;
    fetch(`/api/reservations?phone=${encodeURIComponent(lookupPhone)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.reservations) setMyReservations(d.reservations);
      })
      .catch(() => {});
  }, [lookupPhone]);

  const selectedBranch = branches.find((b) => b.id === branchId) || branches[0];
  const menuItems = selectedBranch?.restaurant.menus.flatMap((m) => m.items) || [];

  const preOrderItems = menuItems
    .filter((item) => (preOrderMap[item.id] || 0) > 0)
    .map((item) => ({
      menuItemId: item.id,
      name: item.name,
      quantity: preOrderMap[item.id],
      price: item.price,
    }));

  const preOrderTotal = preOrderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBranch) return;
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branchId: selectedBranch.id,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          partySize,
          reservedFor,
          tableNumber: tableNumber ? parseInt(tableNumber, 10) : null,
          preOrderNotes: preOrderNotes.trim() || null,
          preOrderItems: preOrderItems.length > 0 ? preOrderItems : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not complete reservation');
      } else {
        setConfirmed(data.reservation);
        trackEvent('reservation_created', { partySize });
        if (typeof window !== 'undefined') {
          localStorage.setItem('restoLoyaltyPhone', customerPhone.trim());
        }
        setLookupPhone(customerPhone.trim());
      }
    } catch {
      setError('Network error submitting reservation');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#14110E] px-4 py-8 text-[#FFF9ED]">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold gold-gradient-text">
              Book a Table &amp; Pre-Order
            </h1>
            <p className="text-xs text-[#D6C7AE]">
              Reserve your table in advance and optionally pre-book dishes so your meal is ready on arrival.
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/menu/spice-garden"
              className="rounded-xl border border-[#D4AF37]/30 bg-[#1E1914] px-3.5 py-2 text-xs font-semibold text-[#D4AF37]"
            >
              View Menu
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-[#D4AF37]/20 bg-[#1E1914] px-3.5 py-2 text-xs text-[#D6C7AE]"
            >
              Home
            </Link>
          </div>
        </div>

        {confirmed && (
          <div className="rounded-2xl border-2 border-[#D4AF37] bg-[#1E1914] p-5 space-y-2">
            <div className="flex items-center gap-2 text-[#D4AF37] font-bold">
              <CheckCircle2 className="h-5 w-5" />
              Table Reservation Received! ({confirmed.status})
            </div>
            <p className="text-xs text-[#FFF9ED]">
              {confirmed.customerName} • Party of {confirmed.partySize} at{' '}
              <span className="font-bold text-[#D4AF37]">{confirmed.branch.name}</span> on{' '}
              {new Date(confirmed.reservedFor).toLocaleString('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
              {confirmed.tableNumber ? ` • Preferred Table #${confirmed.tableNumber}` : ''}
            </p>
            {confirmed.preOrderItems && confirmed.preOrderItems.length > 0 && (
              <p className="text-xs text-[#D6C7AE]">
                Pre-Booked Dishes:{' '}
                {confirmed.preOrderItems.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
              </p>
            )}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-[#D4AF37]/25 bg-[#1E1914] p-6 space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <div>
              <label className="font-semibold text-[#D6C7AE]">Select Branch</label>
              <select
                value={branchId}
                onChange={(e) => {
                  setBranchId(e.target.value);
                  setTableNumber('');
                }}
                className="mt-1.5 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2.5 text-sm text-[#FFF9ED] outline-none"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.restaurant.name} — {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 font-semibold text-[#D6C7AE]">
                <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" /> Date &amp; Time
              </label>
              <input
                required
                type="datetime-local"
                value={reservedFor}
                onChange={(e) => setReservedFor(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2.5 text-sm text-[#FFF9ED] outline-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 font-semibold text-[#D6C7AE]">
                <Users className="h-3.5 w-3.5 text-[#D4AF37]" /> Party Size (Guests)
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                {[2, 4, 6, 8].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPartySize(n)}
                    className={`rounded-xl px-3.5 py-2 font-bold ${
                      partySize === n
                        ? 'bg-[#D4AF37] text-[#14110E]'
                        : 'border border-[#D4AF37]/25 bg-[#14110E] text-[#D6C7AE]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={partySize}
                  onChange={(e) => setPartySize(parseInt(e.target.value, 10) || 2)}
                  className="w-16 rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-2.5 py-2 text-center text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 font-semibold text-[#D6C7AE]">
                <Clock className="h-3.5 w-3.5 text-[#D4AF37]" /> Preferred Table (Optional)
              </label>
              <select
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2.5 text-sm text-[#FFF9ED] outline-none"
              >
                <option value="">Any Available Table</option>
                {selectedBranch?.tables.map((t) => (
                  <option key={t.tableNumber} value={t.tableNumber}>
                    Table #{t.tableNumber} ({t.capacity} seats)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-[#D6C7AE]">Your Name</label>
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="mt-1.5 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2.5 text-sm outline-none"
              />
            </div>

            <div>
              <label className="font-semibold text-[#D6C7AE]">Phone Number</label>
              <input
                required
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="mt-1.5 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2.5 text-sm outline-none"
              />
            </div>
          </div>

          {/* Optional Pre-Book Dishes */}
          <div className="border-t border-[#D4AF37]/15 pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#D4AF37]">
                <Utensils className="h-4 w-4" />
                Pre-Book Dishes (Optional — Served Hot on Arrival)
              </div>
              {preOrderTotal > 0 && (
                <span className="text-xs font-bold text-[#FFF9ED]">
                  Pre-Order: Rs {preOrderTotal.toLocaleString('en-IN')}
                </span>
              )}
            </div>

            <div className="grid gap-2 sm:grid-cols-2 max-h-56 overflow-y-auto pr-1">
              {menuItems.map((item) => {
                const qty = preOrderMap[item.id] || 0;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-[#D4AF37]/15 bg-[#14110E] px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#FFF9ED]">{item.name}</div>
                      <div className="text-[11px] text-[#D4AF37]">Rs {item.price}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {qty > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setPreOrderMap((p) => ({ ...p, [item.id]: Math.max(0, qty - 1) }))
                            }
                            className="rounded-lg bg-[#28211A] p-1"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="font-bold">{qty}</span>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setPreOrderMap((p) => ({ ...p, [item.id]: qty + 1 }))}
                        className="rounded-lg bg-[#D4AF37] p-1 text-[#14110E]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <input
              value={preOrderNotes}
              onChange={(e) => setPreOrderNotes(e.target.value)}
              placeholder="Special requests (e.g. Birthday cake, High chair, Jain food, Window seat)"
              className="w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2.5 text-xs outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-[#D4AF37]/40 bg-[#14110E] px-4 py-2.5 text-xs text-[#D4AF37]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !selectedBranch}
            className="w-full rounded-2xl bg-[#D4AF37] py-3.5 text-sm font-bold text-[#14110E] hover:opacity-95 disabled:opacity-60"
          >
            {submitting ? 'Confirming Reservation...' : 'Confirm Table Reservation'}
          </button>
        </form>

        {/* My Reservations Lookup */}
        <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold">My Reservations</h2>
            <div className="flex items-center gap-2 rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-1.5 text-xs">
              <Phone className="h-3.5 w-3.5 text-[#D4AF37]" />
              <input
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
                placeholder="Check by phone..."
                className="bg-transparent outline-none"
              />
            </div>
          </div>

          {myReservations.length === 0 ? (
            <p className="text-xs text-[#D6C7AE]">
              Enter your 10-digit phone number to check upcoming table bookings.
            </p>
          ) : (
            <div className="space-y-2">
              {myReservations.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/15 bg-[#14110E] p-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#FFF9ED]">
                      {r.branch.name} • Party of {r.partySize}
                      {r.tableNumber ? ` • Table #${r.tableNumber}` : ''}
                    </div>
                    <div className="text-[#D6C7AE]">
                      {new Date(r.reservedFor).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </div>
                  </div>
                  <span className="rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/15 px-3 py-1 text-[10px] font-bold text-[#D4AF37]">
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
