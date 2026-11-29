'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/ui/Navbar';
import { useAuthGuard } from '@/components/auth/AuthGuard';
import { useToast } from '@/components/ui/Toast';
import { LiveQR } from '@/components/ui/LiveQR';
import {
  Users,
  CalendarClock,
  Wallet,
  Star,
  Search,
  Phone,
  CheckCircle2,
  XCircle,
  Clock,
  IndianRupee,
} from 'lucide-react';

type TabId = 'customers' | 'reservations' | 'expenses' | 'feedback';

interface Customer {
  id: string;
  name: string;
  phone: string;
  totalOrders: number;
  totalSpent: number;
  stamps: number;
  lastVisit: string | null;
}

interface Reservation {
  id: string;
  customerName: string;
  customerPhone: string;
  partySize: number;
  reservedFor: string;
  tableNumber: number | null;
  status: string;
  preOrderNotes: string | null;
  branch?: { name: string };
}

interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  vendorName: string | null;
  isPaid: boolean;
  dueAmount: number;
  createdAt: string;
}

interface Feedback {
  id: string;
  orderNumber: number;
  tableNumber: number | null;
  tasteRating: number;
  serviceRating: number;
  feedbackComment: string | null;
  feedbackResolved: boolean;
  waiterName: string | null;
  createdAt: string;
}

const STATUS_BADGE: Record<string, string> = {
  PENDING: 'bg-[#28211A] text-[#D6C7AE] border-[#D4AF37]/20',
  CONFIRMED: 'bg-[#D4AF37]/15 text-[#D4AF37] border-[#D4AF37]/40',
  SEATED: 'bg-[#D4AF37]/30 text-[#FFF9ED] border-[#D4AF37]',
  CANCELLED: 'bg-[#1E1914] text-[#D6C7AE]/60 border-[#D4AF37]/10',
  COMPLETED: 'bg-[#28211A] text-[#D6C7AE] border-[#D4AF37]/15',
};

export default function CRMPage() {
  const { session } = useAuthGuard(['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN']);
  const { showToast } = useToast();
  const [tab, setTab] = useState<TabId>('customers');
  const [search, setSearch] = useState('');

  // Data stores
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    const [cRes, rRes, eRes, dRes] = await Promise.all([
      fetch('/api/customers'),
      fetch('/api/reservations'),
      fetch('/api/expenses'),
      fetch('/api/owner/dashboard'),
    ]);

    if (cRes.ok) {
      const d = await cRes.json();
      setCustomers(d.customers || []);
    }
    if (rRes.ok) {
      const d = await rRes.json();
      setReservations(d.reservations || []);
    }
    if (eRes.ok) {
      const d = await eRes.json();
      setExpenses(d.expenses || []);
    }
    if (dRes.ok) {
      const d = await dRes.json();
      setFeedback(d.recentFeedback || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/customers').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/reservations').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/expenses').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/owner/dashboard').then((r) => (r.ok ? r.json() : null)),
    ]).then(([cData, rData, eData, dData]) => {
      if (!active) return;
      if (cData) setCustomers(cData.customers || []);
      if (rData) setReservations(rData.reservations || []);
      if (eData) setExpenses(eData.expenses || []);
      if (dData) setFeedback(dData.recentFeedback || []);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const markFeedbackResolved = async (orderId: string) => {
    await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ feedbackResolved: true }),
    });
    showToast('Feedback marked resolved');
    loadAll();
  };

  const toggleExpensePaid = async (id: string, isPaid: boolean) => {
    await fetch('/api/expenses', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, isPaid: !isPaid }),
    });
    showToast(isPaid ? 'Expense marked unpaid' : 'Expense marked paid');
    loadAll();
  };

  const updateReservationStatus = async (id: string, status: string) => {
    await fetch(`/api/reservations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    showToast(`Reservation ${status.toLowerCase()}`);
    loadAll();
  };

  const q = search.trim().toLowerCase();

  const filteredCustomers = customers.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q)
  );

  const filteredReservations = reservations.filter(
    (r) =>
      !q ||
      r.customerName.toLowerCase().includes(q) ||
      r.customerPhone.includes(q)
  );

  const filteredExpenses = expenses.filter(
    (e) =>
      !q ||
      e.title.toLowerCase().includes(q) ||
      (e.vendorName || '').toLowerCase().includes(q)
  );

  const filteredFeedback = feedback.filter(
    (f) =>
      !q ||
      (f.feedbackComment || '').toLowerCase().includes(q) ||
      (f.waiterName || '').toLowerCase().includes(q)
  );

  const TABS: { id: TabId; label: string; icon: typeof Users; count: number }[] = [
    { id: 'customers', label: 'Customers', icon: Users, count: customers.length },
    { id: 'reservations', label: 'Reservations', icon: CalendarClock, count: reservations.length },
    { id: 'expenses', label: 'Expenses', icon: Wallet, count: expenses.length },
    { id: 'feedback', label: 'Feedback', icon: Star, count: feedback.length },
  ];

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="min-h-screen bg-[#14110E] text-[#FFF9ED]">
      <Navbar title="CRM" />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold gold-gradient-text">
              CRM — Customer Intelligence
            </h1>
            <p className="text-xs text-[#D6C7AE]">
              Customers • Reservations • Expenses • Feedback — all in one place
            </p>
          </div>
          <Link
            href="/dashboard"
            className="rounded-xl border border-[#D4AF37]/30 bg-[#1E1914] px-4 py-2 text-xs font-bold text-[#D4AF37] hover:border-[#D4AF37]"
          >
            ← Dashboard
          </Link>
        </div>

        {/* Tab bar */}
        <div className="mt-6 flex flex-wrap gap-2 border-b border-[#D4AF37]/15 pb-3">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => { setTab(t.id); setSearch(''); }}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FFF9ED]'
                  : 'border-[#D4AF37]/15 bg-[#1E1914] text-[#D6C7AE] hover:border-[#D4AF37]/50'
              }`}
            >
              <t.icon className="h-3.5 w-3.5 text-[#D4AF37]" />
              {t.label}
              <span className="rounded-full bg-[#D4AF37]/20 px-2 py-0.5 text-[10px] font-bold text-[#D4AF37]">
                {t.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#D4AF37]/25 bg-[#1E1914] px-3 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-[#D4AF37]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              tab === 'customers' ? 'Search by name or phone…'
              : tab === 'reservations' ? 'Search by customer name or phone…'
              : tab === 'expenses' ? 'Search by title or vendor…'
              : 'Search by comment or waiter name…'
            }
            className="flex-1 bg-transparent text-xs text-[#FFF9ED] placeholder:text-[#D6C7AE]/60 outline-none"
          />
        </div>

        {loading && (
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-2xl border border-[#D4AF37]/10 bg-[#1E1914]" />
            ))}
          </div>
        )}

        {/* ─── CUSTOMERS ─── */}
        {!loading && tab === 'customers' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCustomers.length === 0 && (
              <p className="col-span-3 text-xs text-[#D6C7AE]">No customers found.</p>
            )}
            {filteredCustomers.map((c) => (
              <div key={c.id} className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-4">
                <div className="flex items-center justify-between">
                  <div className="font-display text-lg font-bold">{c.name}</div>
                  <div className="flex items-center gap-1 text-xs text-[#D4AF37]">
                    <Star className="h-3.5 w-3.5" />
                    {c.stamps} stamps
                  </div>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-[#D6C7AE]">
                  <Phone className="h-3 w-3 text-[#D4AF37]" />
                  {c.phone}
                </div>
                <div className="mt-2 flex flex-wrap gap-3 text-xs">
                  <span className="text-[#D6C7AE]">{c.totalOrders} orders</span>
                  <span className="font-bold text-[#D4AF37]">
                    Rs {(c.totalSpent || 0).toLocaleString('en-IN')}
                  </span>
                  {c.lastVisit && (
                    <span className="text-[#D6C7AE]">
                      Last: {new Date(c.lastVisit).toLocaleDateString()}
                    </span>
                  )}
                </div>
                {/* Quick-link: Book a Table for this customer */}
                <Link
                  href={`/reserve?phone=${encodeURIComponent(c.phone)}&name=${encodeURIComponent(c.name)}`}
                  className="mt-3 inline-block text-[11px] font-bold text-[#D4AF37] hover:underline"
                >
                  + Book Table for Them →
                </Link>
              </div>
            ))}
          </div>
        )}

        {/* ─── RESERVATIONS ─── */}
        {!loading && tab === 'reservations' && (
          <div className="mt-4 space-y-3">
            {filteredReservations.length === 0 && (
              <p className="text-xs text-[#D6C7AE]">No reservations found.</p>
            )}
            {filteredReservations.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-lg font-bold">{r.customerName}</span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        STATUS_BADGE[r.status] || STATUS_BADGE.PENDING
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-[#D6C7AE]">
                    <span className="flex items-center gap-1">
                      <Phone className="h-3 w-3 text-[#D4AF37]" /> {r.customerPhone}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3 text-[#D4AF37]" /> {r.partySize} guests
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-[#D4AF37]" />
                      {new Date(r.reservedFor).toLocaleString([], {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                    {r.tableNumber && (
                      <span className="font-bold text-[#D4AF37]">Table #{r.tableNumber}</span>
                    )}
                    {r.branch && <span>{r.branch.name}</span>}
                  </div>
                  {r.preOrderNotes && (
                    <div className="mt-1.5 text-[11px] italic text-[#D6C7AE]">
                      &ldquo;{r.preOrderNotes}&rdquo;
                    </div>
                  )}
                </div>
                {/* Table QR for the booked table */}
                {r.tableNumber && appUrl && (
                  <LiveQR
                    url={`${appUrl}/menu/${r.branch?.name || 'branch'}/${r.tableNumber}`}
                    size={80}
                    label={`T#${r.tableNumber}`}
                    showDownload={false}
                  />
                )}
                <div className="flex flex-wrap gap-2 self-end">
                  {r.status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => updateReservationStatus(r.id, 'CONFIRMED')}
                      className="flex items-center gap-1 rounded-xl border border-[#D4AF37]/40 bg-[#28211A] px-3 py-1.5 text-xs font-bold"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#D4AF37]" /> Confirm
                    </button>
                  )}
                  {(r.status === 'PENDING' || r.status === 'CONFIRMED') && (
                    <button
                      type="button"
                      onClick={() => updateReservationStatus(r.id, 'CANCELLED')}
                      className="flex items-center gap-1 rounded-xl border border-[#D4AF37]/15 bg-[#14110E] px-3 py-1.5 text-xs font-semibold text-[#D6C7AE]"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ─── EXPENSES ─── */}
        {!loading && tab === 'expenses' && (
          <div className="mt-4 space-y-2">
            {filteredExpenses.length === 0 && (
              <p className="text-xs text-[#D6C7AE]">No expenses found.</p>
            )}
            {/* Summary row */}
            {filteredExpenses.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-4 text-xs">
                <span className="text-[#D6C7AE]">
                  Total:{' '}
                  <strong className="text-[#FFF9ED]">
                    Rs{' '}
                    {filteredExpenses
                      .reduce((s, e) => s + e.amount, 0)
                      .toLocaleString('en-IN')}
                  </strong>
                </span>
                <span className="text-[#D4AF37]">
                  Due:{' '}
                  <strong>
                    Rs{' '}
                    {filteredExpenses
                      .filter((e) => !e.isPaid)
                      .reduce((s, e) => s + e.dueAmount, 0)
                      .toLocaleString('en-IN')}
                  </strong>
                </span>
              </div>
            )}
            {filteredExpenses.map((e) => (
              <div
                key={e.id}
                className="flex items-center justify-between rounded-xl border border-[#D4AF37]/15 bg-[#1E1914] px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#FFF9ED]">{e.title}</span>
                  <span className="ml-2 text-[#D6C7AE]">[{e.category}]</span>
                  {e.vendorName && (
                    <span className="ml-2 text-[#D6C7AE]">• {e.vendorName}</span>
                  )}
                  <div className="mt-0.5 text-[#D6C7AE]/70">
                    {new Date(e.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-0.5 font-bold text-[#FFF9ED]">
                    <IndianRupee className="h-3 w-3" />
                    {e.amount.toLocaleString('en-IN')}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleExpensePaid(e.id, e.isPaid)}
                    className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                      e.isPaid
                        ? 'bg-[#28211A] text-[#D6C7AE]'
                        : 'bg-[#D4AF37] text-[#14110E]'
                    }`}
                  >
                    {e.isPaid ? 'Paid' : 'Mark Paid'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ─── FEEDBACK ─── */}
        {!loading && tab === 'feedback' && (
          <div className="mt-4 space-y-3">
            {filteredFeedback.length === 0 && (
              <p className="text-xs text-[#D6C7AE]">No feedback yet.</p>
            )}
            {filteredFeedback.map((fb) => (
              <div
                key={fb.id}
                className="rounded-xl border border-[#D4AF37]/15 bg-[#1E1914] p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-[#FFF9ED]">
                      Order #{fb.orderNumber}
                      {fb.tableNumber ? ` • Table #${fb.tableNumber}` : ''}
                    </span>
                    {fb.waiterName && (
                      <span className="ml-2 text-[#D6C7AE]">— {fb.waiterName}</span>
                    )}
                  </div>
                  <span className="font-bold text-[#D4AF37]">
                    Taste {fb.tasteRating}★ • Service {fb.serviceRating}★
                  </span>
                </div>
                {fb.feedbackComment && (
                  <p className="mt-1.5 italic text-[#D6C7AE]">
                    &ldquo;{fb.feedbackComment}&rdquo;
                  </p>
                )}
                {(fb.tasteRating <= 3 || fb.serviceRating <= 3) && (
                  <div className="mt-2">
                    {fb.feedbackResolved ? (
                      <span className="rounded-md bg-[#28211A] px-2 py-0.5 text-[10px] font-semibold text-[#D6C7AE]">
                        Resolved
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => markFeedbackResolved(fb.id)}
                        className="rounded-md bg-[#D4AF37] px-2.5 py-1 text-[10px] font-bold text-[#14110E]"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Global CRM quick stats bar */}
      {!loading && session?.user && (
        <div className="fixed bottom-0 inset-x-0 md:hidden border-t border-[#D4AF37]/20 bg-[#14110E]/95 backdrop-blur-md">
          <div className="flex">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-bold ${
                  tab === t.id ? 'text-[#D4AF37]' : 'text-[#D6C7AE]'
                }`}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
