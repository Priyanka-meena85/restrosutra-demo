'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { CheckCircle2, QrCode, Split, ArrowLeft } from 'lucide-react';

interface OrderDetail {
  id: string;
  orderNumber: number;
  branchId: string;
  status: string;
  subtotal: number;
  gstAmount: number;
  totalAmount: number;
  orderType: string;
  tableNumber: number | null;
  tasteRating?: number | null;
  serviceRating?: number | null;
  branch?: { name: string; slug: string; googleReviewUrl?: string | null };
  items: Array<{ id: string; name: string; quantity: number; totalPrice: number }>;
}

const STAGES = ['PLACED', 'PREPARING', 'READY', 'COMPLETED'];

export default function TrackOrderPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [splitPeople, setSplitPeople] = useState(2);
  const [splitMethod, setSplitMethod] = useState<'UPI' | 'CASH' | 'CARD'>('UPI');
  const [upiQr, setUpiQr] = useState<string | null>(null);
  const [upiUri, setUpiUri] = useState<string | null>(null);
  const [paymentDone, setPaymentDone] = useState(false);
  const [tasteRating, setTasteRating] = useState(5);
  const [serviceRating, setServiceRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  const submitFeedback = async () => {
    if (!order) return;
    const res = await fetch(`/api/orders/${order.id}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tasteRating,
        serviceRating,
        comment: feedbackComment.trim() || undefined,
      }),
    });
    if (res.ok) setFeedbackSent(true);
  };

  useEffect(() => {
    let active = true;
    fetch(`/api/orders/${orderId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.order) setOrder(d.order);
      });
    return () => {
      active = false;
    };
  }, [orderId]);

  useEffect(() => {
    if (!order?.branchId) return;
    const es = new EventSource(`/api/realtime/stream?branchId=${order.branchId}`);
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'order.updated' && msg.data?.order?.id === order.id) {
          setOrder(msg.data.order);
        }
      } catch {
        // Heartbeat
      }
    };
    return () => es.close();
  }, [order?.branchId, order?.id]);

  const stageIndex = order
    ? Math.max(
        0,
        order.status === 'ACCEPTED'
          ? 1
          : STAGES.indexOf(order.status)
      )
    : 0;
  const progressPct = Math.round(((stageIndex + 1) / STAGES.length) * 100);

  const handlePay = async () => {
    if (!order) return;
    const perPerson = Math.round((order.totalAmount / splitPeople) * 100) / 100;
    const splits = Array.from({ length: splitPeople }, () => ({
      amount: perPerson,
      method: splitMethod,
    }));

    const res = await fetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: order.id,
        splits,
        action: splitMethod === 'UPI' ? 'INITIATE' : 'CONFIRM',
      }),
    });
    const data = await res.json();
    if (data.upiUri) setUpiUri(data.upiUri);
    if (data.qrDataUrl) setUpiQr(data.qrDataUrl);
    else if (data.success) setPaymentDone(true);
  };

  const confirmUpi = async () => {
    if (!order) return;
    const perPerson = Math.round((order.totalAmount / splitPeople) * 100) / 100;
    const splits = Array.from({ length: splitPeople }, () => ({
      amount: perPerson,
      method: splitMethod,
    }));
    const res = await fetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: order.id, splits, action: 'CONFIRM' }),
    });
    if (res.ok) {
      setPaymentDone(true);
      setUpiQr(null);
      setUpiUri(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] px-4 py-8 text-[#FFF8E7]">
      <div className="mx-auto max-w-xl">
        <Link
          href={order?.branch?.slug ? `/menu/${order.branch.slug}/${order.tableNumber || 1}` : '/menu/spice-garden'}
          className="inline-flex items-center gap-1.5 text-xs text-[#D4AF37] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Menu
        </Link>

        {!order ? (
          <div className="mt-10 text-center text-sm text-[#B8AD96]">Loading order #{orderId.slice(0, 6)}...</div>
        ) : (
          <div className="mt-4 rounded-3xl border border-[#D4AF37]/30 bg-[#12110E] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs uppercase tracking-widest text-[#D4AF37]">
                  {order.branch?.name || 'Spice Garden'} • {order.orderType}
                </span>
                <h1 className="font-display text-3xl font-bold">Order #{order.orderNumber}</h1>
              </div>
              <span className="rounded-full border border-[#D4AF37]/40 bg-[#1E1914] px-3.5 py-1 text-xs font-bold text-[#D4AF37]">
                {order.status}
              </span>
            </div>

            {/* Animated Gold Progress Line */}
            <div className="mt-6">
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#1A1712]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-[#C9A227] via-[#D4AF37] to-[#FFF8E7]"
                />
              </div>
              <div className="mt-2.5 grid grid-cols-4 text-center text-[11px] font-semibold">
                {STAGES.map((st, idx) => (
                  <span key={st} className={idx <= stageIndex ? 'text-[#D4AF37]' : 'text-[#B8AD96]'}>
                    {st}
                  </span>
                ))}
              </div>
            </div>

            {/* Items */}
            <div className="mt-6 space-y-2 border-t border-[#D4AF37]/15 pt-4 text-sm">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between">
                  <span>
                    {item.quantity}x {item.name}
                  </span>
                  <span className="font-semibold">Rs {item.totalPrice}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-[#D4AF37]/15 pt-3 text-base font-bold">
                <span>Grand Total (incl. GST)</span>
                <span className="text-[#D4AF37]">Rs {order.totalAmount}</span>
              </div>
            </div>

            {/* Split Payment */}
            {paymentDone ? (
              <div className="mt-5 flex items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#1E1914] p-3.5 text-xs font-semibold text-[#FFF9ED]">
                <CheckCircle2 className="h-4 w-4 text-[#D4AF37]" />
                Payment Captured! Enjoy your meal.
              </div>
            ) : (
              <div className="mt-5 space-y-3 rounded-2xl border border-[#D4AF37]/15 bg-[#0A0A0A] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-[#B8AD96]">
                    <Split className="h-3.5 w-3.5 text-[#D4AF37]" />
                    Split Bill Between:
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSplitPeople(Math.max(1, splitPeople - 1))}
                      className="rounded bg-[#1A1712] px-2.5 py-1 font-bold"
                    >
                      -
                    </button>
                    <span className="font-bold">{splitPeople}</span>
                    <button
                      onClick={() => setSplitPeople(splitPeople + 1)}
                      className="rounded bg-[#1A1712] px-2.5 py-1 font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['UPI', 'CASH', 'CARD'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setSplitMethod(m)}
                      className={`rounded-lg py-2 text-xs font-bold ${
                        splitMethod === m
                          ? 'bg-[#D4AF37] text-[#0A0A0A]'
                          : 'border border-[#D4AF37]/20 bg-[#12110E]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <button
                  onClick={handlePay}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] py-3 text-xs font-bold text-[#14110E]"
                >
                  <QrCode className="h-4 w-4" />
                  Pay Rs {(order.totalAmount / splitPeople).toFixed(2)} / person via {splitMethod}
                </button>
                {upiQr && (
                  <div className="flex flex-col items-center gap-2.5 rounded-xl bg-[#FFF8E7] p-4 text-[#0A0A0A]">
                    {upiUri && (
                      <a
                        href={upiUri}
                        className="w-full rounded-lg bg-[#14110E] py-2.5 text-center text-xs font-bold text-[#D4AF37]"
                      >
                        Pay via UPI App (GPay / PhonePe)
                      </a>
                    )}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={upiQr} alt="UPI QR" className="h-44 w-44" />
                    <button
                      onClick={confirmUpi}
                      className="w-full rounded-lg bg-[#D4AF37] py-2 text-xs font-bold text-[#0A0A0A]"
                    >
                      Confirm UPI Payment
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 1-Tap Feedback (Taste + Service) + Smart Review Routing */}
            <div
              className={`mt-5 rounded-2xl border p-4 ${
                order.status === 'COMPLETED' || paymentDone
                  ? 'border-[#D4AF37] bg-[#1E1914]'
                  : 'border-[#D4AF37]/25 bg-[#14110E]'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                  1-Tap Feedback
                </div>
                {(order.status === 'COMPLETED' || paymentDone) && !feedbackSent && (
                  <span className="rounded-full bg-[#D4AF37]/20 px-2 py-0.5 text-[10px] font-bold text-[#D4AF37]">
                    How was your meal?
                  </span>
                )}
              </div>
              {feedbackSent ? (
                <div className="mt-2.5 space-y-2.5">
                  <p className="text-xs font-semibold text-[#FFF9ED]">
                    Thank you! Taste {tasteRating}★ • Service {serviceRating}★ saved.
                  </p>
                  {tasteRating >= 4 && serviceRating >= 4 ? (
                    <a
                      href={
                        order.branch?.googleReviewUrl ||
                        `https://www.google.com/search?q=${encodeURIComponent(
                          `${order.branch?.name || 'Spice Garden'} restaurant review`
                        )}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex w-full items-center justify-center rounded-xl bg-[#D4AF37] py-2.5 text-xs font-bold text-[#14110E]"
                    >
                      Loved it? Leave a 1-Tap Google Review ★
                    </a>
                  ) : (
                    <p className="text-[11px] text-[#D6C7AE]">
                      Your private feedback has been shared directly with the restaurant manager.
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-3 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#D6C7AE]">Taste</span>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setTasteRating(n)}
                          className={`h-7 w-7 rounded-lg font-bold ${
                            n <= tasteRating ? 'bg-[#D4AF37] text-[#14110E]' : 'bg-[#1E1914] text-[#D6C7AE]'
                          }`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#D6C7AE]">Service</span>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setServiceRating(n)}
                          className={`h-7 w-7 rounded-lg font-bold ${
                            n <= serviceRating ? 'bg-[#D4AF37] text-[#14110E]' : 'bg-[#1E1914] text-[#D6C7AE]'
                          }`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                  {(tasteRating <= 3 || serviceRating <= 3) && (
                    <textarea
                      rows={2}
                      value={feedbackComment}
                      onChange={(e) => setFeedbackComment(e.target.value)}
                      placeholder="What could we improve? (Private to Manager)"
                      className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#14110E] p-2.5 text-xs text-[#FFF9ED] outline-none"
                    />
                  )}
                  <button
                    type="button"
                    onClick={submitFeedback}
                    className="w-full rounded-xl bg-[#D4AF37] py-2 text-xs font-bold text-[#14110E]"
                  >
                    Submit Feedback
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
              <Link
                href={
                  order.branch?.slug && order.tableNumber
                    ? `/menu/${order.branch.slug}/${order.tableNumber}`
                    : `/menu/${order.branch?.slug || 'spice-garden'}`
                }
                className="rounded-xl border border-[#D4AF37]/35 bg-[#1E1914] px-4 py-2 text-xs font-bold text-[#D4AF37] hover:border-[#D4AF37]"
              >
                + Add More Items{order.tableNumber ? ` (Table #${order.tableNumber})` : ''}
              </Link>
              <Link href="/my-orders" className="text-xs font-semibold text-[#D6C7AE] hover:text-[#D4AF37] hover:underline">
                View Past Orders &amp; Stamps →
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
