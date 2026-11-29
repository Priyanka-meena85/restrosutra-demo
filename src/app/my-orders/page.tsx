'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Phone, Receipt, Award, ArrowRight, Clock } from 'lucide-react';

interface CustomerOrder {
  id: string;
  orderNumber: number;
  status: string;
  orderType: string;
  tableNumber: number | null;
  totalAmount: number;
  createdAt: string;
  branchName: string;
  branchSlug: string;
  isPaid: boolean;
  items: Array<{ id: string; name: string; quantity: number; totalPrice: number }>;
}

interface LoyaltyProfile {
  id: string;
  name: string | null;
  restaurantName: string;
  stamps: number;
  totalVisits: number;
  totalSpent: number;
}

export default function MyOrdersPage() {
  const [phone, setPhone] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('restoLoyaltyPhone') || '';
    }
    return '';
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [profiles, setProfiles] = useState<LoyaltyProfile[]>([]);
  const [searched, setSearched] = useState(false);

  const fetchOrders = async (targetPhone: string) => {
    const clean = targetPhone.trim();
    if (clean.length < 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/customer/orders?phone=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load orders');
      } else {
        setOrders(data.orders || []);
        setProfiles(data.loyaltyProfiles || []);
        setSearched(true);
        if (typeof window !== 'undefined') {
          localStorage.setItem('restoLoyaltyPhone', clean);
        }
      }
    } catch {
      setError('Network error loading order history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (phone && phone.length >= 10) {
      fetch(`/api/customer/orders?phone=${encodeURIComponent(phone)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) {
            setOrders(d.orders || []);
            setProfiles(d.loyaltyProfiles || []);
            setSearched(true);
          }
        })
        .catch(() => {});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-[#14110E] text-[#FFF9ED] px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold gold-gradient-text">My Orders &amp; Stamps</h1>
            <p className="text-xs text-[#D6C7AE]">
              Enter your phone number to view past bills and loyalty stamp progress.
            </p>
          </div>
          <Link
            href="/menu/spice-garden"
            className="rounded-xl border border-[#D4AF37]/30 bg-[#1E1914] px-3.5 py-2 text-xs font-semibold text-[#D4AF37]"
          >
            Back to Menu
          </Link>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchOrders(phone);
          }}
          className="flex gap-2 rounded-2xl border border-[#D4AF37]/25 bg-[#1E1914] p-3"
        >
          <div className="flex flex-1 items-center gap-2 px-2">
            <Phone className="h-4 w-4 text-[#D4AF37]" />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter 10-digit phone number..."
              className="w-full bg-transparent text-sm text-[#FFF9ED] outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-[#D4AF37] px-5 py-2.5 text-xs font-bold text-[#14110E]"
          >
            {loading ? 'Checking...' : 'View Orders'}
          </button>
        </form>

        {error && (
          <div className="rounded-xl border border-[#D4AF37]/40 bg-[#1E1914] px-4 py-3 text-xs text-[#D4AF37]">
            {error}
          </div>
        )}

        {profiles.length > 0 && (
          <div className="space-y-3">
            {profiles.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-[#D4AF37]/35 bg-[#1E1914] p-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <Award className="h-6 w-6 text-[#D4AF37]" />
                  <div>
                    <div className="text-sm font-bold text-[#FFF9ED]">{p.restaurantName} Club</div>
                    <div className="text-xs text-[#D6C7AE]">
                      {p.totalVisits} visits • Total Spent: Rs {p.totalSpent.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-xl font-bold text-[#D4AF37]">{p.stamps}/5 ★</div>
                  <div className="text-[10px] text-[#D6C7AE]">Loyalty Stamps</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {searched && orders.length === 0 && (
          <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#1E1914] p-8 text-center text-xs text-[#D6C7AE]">
            No past orders found for this phone number.
          </div>
        )}

        <div className="space-y-3">
          {orders.map((o) => (
            <div
              key={o.id}
              className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-[#D4AF37]" />
                  <span className="font-bold text-sm text-[#FFF9ED]">
                    Order #{o.orderNumber} • {o.branchName}
                  </span>
                </div>
                <span className="rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#D4AF37]">
                  {o.isPaid ? 'PAID' : o.status}
                </span>
              </div>

              <div className="text-xs text-[#D6C7AE] space-y-1">
                {o.items.map((item) => (
                  <div key={item.id} className="flex justify-between">
                    <span>
                      {item.quantity}x {item.name}
                    </span>
                    <span>Rs {item.totalPrice.toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-[#D4AF37]/15 pt-2.5 text-xs">
                <span className="flex items-center gap-1 text-[#D6C7AE]">
                  <Clock className="h-3.5 w-3.5" />
                  {new Date(o.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-[#FFF9ED]">
                    Total: Rs {o.totalAmount.toLocaleString('en-IN')}
                  </span>
                  <Link
                    href={`/track/${o.id}`}
                    className="inline-flex items-center gap-1 text-[#D4AF37] font-semibold hover:underline"
                  >
                    Track / Bill <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
