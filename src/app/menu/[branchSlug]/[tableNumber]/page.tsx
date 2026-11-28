'use client';

import { useEffect, useMemo, useState, use } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  BellRing,
  ShoppingBag,
  MapPin,
  Plus,
  Minus,
  X,
  CheckCircle2,
  Clock,
  Sparkles,
  QrCode,
  Split,
  Leaf,
  Flame,
} from 'lucide-react';

interface Customization {
  id: string;
  name: string;
  type: string;
  price: number;
}

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  category: string;
  price: number;
  isVeg: boolean;
  isAvailable: boolean;
  outOfStockReason?: string | null;
  imageUrl: string | null;
  prepTimeMin: number;
  customizations: Customization[];
}

interface CartItem {
  key: string;
  menuItem: MenuItem;
  quantity: number;
  selectedCustomizations: Customization[];
}

interface TrackedOrder {
  id: string;
  orderNumber: number;
  status: string;
  totalAmount: number;
  subtotal: number;
  gstAmount: number;
  billGenerated: boolean;
  billNumber?: string | null;
  items: Array<{ name: string; quantity: number; totalPrice: number }>;
}

export default function CustomerMenuPage({
  params,
}: {
  params: Promise<{ branchSlug: string; tableNumber: string }>;
}) {
  const { branchSlug, tableNumber } = use(params);
  const tableNum = parseInt(tableNumber, 10) || 1;

  const [loading, setLoading] = useState(true);
  const [restaurantName, setRestaurantName] = useState('Spice Garden');
  const [branch, setBranch] = useState<{
    id: string;
    name: string;
    address: string;
    upiId?: string;
    latitude: number;
    longitude: number;
    geoRadiusM: number;
  } | null>(null);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [vegOnly, setVegOnly] = useState<'ALL' | 'VEG' | 'NON_VEG'>('ALL');
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  // Customization modal
  const [modalItem, setModalItem] = useState<MenuItem | null>(null);
  const [modalQty, setModalQty] = useState(1);
  const [modalCustIds, setModalCustIds] = useState<string[]>([]);

  // Cart & Checkout
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [orderType, setOrderType] = useState<'DINE_IN' | 'TAKEAWAY' | 'DELIVERY'>('DINE_IN');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<string>('Checking GPS...');
  const [orderError, setOrderError] = useState('');
  const [placing, setPlacing] = useState(false);

  // Tracking & Split Billing
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrder | null>(null);
  const [waiterToast, setWaiterToast] = useState('');
  const [splitPeople, setSplitPeople] = useState(2);
  const [splitMethod, setSplitMethod] = useState<'UPI' | 'CASH' | 'CARD'>('UPI');
  const [upiQr, setUpiQr] = useState<string | null>(null);
  const [paymentDone, setPaymentDone] = useState(false);

  useEffect(() => {
    fetch(`/api/menu/${branchSlug}?table=${tableNum}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.branch) {
          setBranch(data.branch);
          setRestaurantName(data.restaurant?.name || 'Spice Garden');
          setItems(data.items || []);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [branchSlug, tableNum]);

  // Real-time order status updates via SSE
  useEffect(() => {
    if (!branch?.id || !trackedOrder?.id) return;
    const es = new EventSource(`/api/realtime/stream?branchId=${branch.id}`);
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'order.updated' && msg.data?.order?.id === trackedOrder.id) {
          setTrackedOrder(msg.data.order);
        }
      } catch {
        // Ignore heartbeat
      }
    };
    return () => es.close();
  }, [branch?.id, trackedOrder?.id]);

  // Request browser GPS
  useEffect(() => {
    if (!navigator.geolocation) {
      setGeoStatus('GPS unavailable');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoStatus('GPS locked');
      },
      () => {
        setGeoStatus('GPS permission denied — tap "Use Table GPS" for demo');
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }, []);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(items.map((i) => i.category)));
    return ['All', ...cats];
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (vegOnly === 'VEG' && !item.isVeg) return false;
      if (vegOnly === 'NON_VEG' && item.isVeg) return false;
      if (activeCategory !== 'All' && item.category !== activeCategory) return false;
      if (search && !item.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [items, vegOnly, activeCategory, search]);

  const subtotal = useMemo(() => {
    return cart.reduce((sum, entry) => {
      const custSum = entry.selectedCustomizations.reduce((a, c) => a + c.price, 0);
      return sum + (entry.menuItem.price + custSum) * entry.quantity;
    }, 0);
  }, [cart]);

  const gst = Math.round(subtotal * 0.05 * 100) / 100;
  const grandTotal = Math.round((subtotal + gst) * 100) / 100;

  const openCustomize = (item: MenuItem) => {
    setModalItem(item);
    setModalQty(1);
    setModalCustIds([]);
  };

  const addToCart = () => {
    if (!modalItem) return;
    const selectedCustomizations = modalItem.customizations.filter((c) => modalCustIds.includes(c.id));
    const key = `${modalItem.id}-${modalCustIds.sort().join(',')}`;
    setCart((prev) => {
      const idx = prev.findIndex((p) => p.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx].quantity += modalQty;
        return next;
      }
      return [...prev, { key, menuItem: modalItem, quantity: modalQty, selectedCustomizations }];
    });
    setModalItem(null);
  };

  const handleWaiterCall = async () => {
    if (!branch) return;
    const res = await fetch('/api/waiter-call', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ branchId: branch.id, tableNumber: tableNum }),
    });
    const data = await res.json();
    setWaiterToast(data.message || `Waiter notified for Table ${tableNum}!`);
    setTimeout(() => setWaiterToast(''), 4000);
  };

  const handlePlaceOrder = async () => {
    if (!branch || cart.length === 0) return;
    setOrderError('');
    setPlacing(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branchId: branch.id,
          orderType,
          tableNumber: orderType === 'DINE_IN' ? tableNum : null,
          latitude: coords?.lat ?? null,
          longitude: coords?.lng ?? null,
          deliveryAddress: orderType === 'DELIVERY' ? deliveryAddress : null,
          customerName: customerName || null,
          customerPhone: customerPhone || null,
          idempotencyKey: `${branch.id}-${tableNum}-${Date.now()}`,
          items: cart.map((c) => ({
            menuItemId: c.menuItem.id,
            quantity: c.quantity,
            customizationIds: c.selectedCustomizations.map((x) => x.id),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrderError(data.error || 'Order could not be placed');
        setPlacing(false);
        return;
      }

      setTrackedOrder(data.order);
      setCart([]);
      setCartOpen(false);
    } catch {
      setOrderError('Network error placing order');
    } finally {
      setPlacing(false);
    }
  };

  const handleGenerateUpiQr = async () => {
    if (!trackedOrder) return;
    const perPerson = Math.round((trackedOrder.totalAmount / splitPeople) * 100) / 100;
    const splits = Array.from({ length: splitPeople }, () => ({
      amount: perPerson,
      method: splitMethod,
    }));

    const res = await fetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: trackedOrder.id,
        splits,
        action: splitMethod === 'UPI' ? 'INITIATE' : 'CONFIRM',
      }),
    });
    const data = await res.json();
    if (data.qrDataUrl) {
      setUpiQr(data.qrDataUrl);
    } else if (data.success) {
      setPaymentDone(true);
    }
  };

  const handleConfirmSplitPayment = async () => {
    if (!trackedOrder) return;
    const perPerson = Math.round((trackedOrder.totalAmount / splitPeople) * 100) / 100;
    const splits = Array.from({ length: splitPeople }, () => ({
      amount: perPerson,
      method: splitMethod,
    }));

    const res = await fetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: trackedOrder.id,
        splits,
        action: 'CONFIRM',
      }),
    });
    if (res.ok) {
      setPaymentDone(true);
      setUpiQr(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#120E0C] text-[#FBF5EC]">
        <div className="animate-pulse font-display text-xl text-[#E87A24]">Loading Spice Garden Menu...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#120E0C] pb-28 text-[#FBF5EC]">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 border-b border-[#FBF5EC]/10 bg-[#120E0C]/95 px-4 py-3.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <div>
            <h1 className="font-display text-xl font-bold text-[#FBF5EC]">{restaurantName}</h1>
            <p className="text-xs text-[#B8A99A]">
              {branch?.name} • <span className="font-semibold text-[#E87A24]">Table #{tableNum}</span>
            </p>
          </div>
          <button
            onClick={handleWaiterCall}
            className="flex items-center gap-1.5 rounded-full border border-[#E87A24]/40 bg-[#E87A24]/15 px-3.5 py-2 text-xs font-bold text-[#E87A24] active:scale-95"
          >
            <BellRing className="h-4 w-4" />
            Waiter Bulayein
          </button>
        </div>

        {waiterToast && (
          <div className="mx-auto mt-2 max-w-2xl rounded-xl bg-[#1E4D3B] px-3 py-2 text-center text-xs font-semibold text-[#FBF5EC]">
            {waiterToast}
          </div>
        )}
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-4">
        {/* Live Order Tracker */}
        {trackedOrder && (
          <motion.section
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 rounded-2xl border border-[#E87A24]/40 bg-[#1C1512] p-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs uppercase tracking-wider text-[#E87A24]">Live Order Tracking</span>
                <h2 className="font-display text-2xl font-bold">Order #{trackedOrder.orderNumber}</h2>
              </div>
              <span className="rounded-full bg-[#1E4D3B] px-3 py-1 text-xs font-bold text-emerald-300">
                {trackedOrder.status}
              </span>
            </div>

            {/* 4-Stage Progress */}
            <div className="mt-4 grid grid-cols-4 gap-2 text-center text-[11px]">
              {['PLACED', 'PREPARING', 'READY', 'COMPLETED'].map((stage, idx) => {
                const orderIdx = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED'].indexOf(
                  trackedOrder.status
                );
                const active =
                  (stage === 'PLACED' && orderIdx >= 0) ||
                  (stage === 'PREPARING' && orderIdx >= 1) ||
                  (stage === 'READY' && orderIdx >= 3) ||
                  (stage === 'COMPLETED' && orderIdx >= 4);
                return (
                  <div
                    key={stage}
                    className={`rounded-lg py-2 font-semibold ${
                      active ? 'bg-[#E87A24] text-[#120E0C]' : 'bg-[#271E19] text-[#B8A99A]'
                    }`}
                  >
                    {idx + 1}. {stage}
                  </div>
                );
              })}
            </div>

            {/* Table-Side Split Billing */}
            <div className="mt-5 border-t border-[#FBF5EC]/10 pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-[#FBF5EC]">Total Bill (incl. 5% GST)</span>
                <span className="font-display text-lg font-bold text-[#E87A24]">
                  Rs {trackedOrder.totalAmount}
                </span>
              </div>

              {paymentDone ? (
                <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#1E4D3B]/60 p-3 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Payment Captured! Thank you for dining at {restaurantName}.
                </div>
              ) : (
                <div className="mt-3 space-y-3 rounded-xl bg-[#120E0C] p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-[#B8A99A]">
                      <Split className="h-3.5 w-3.5 text-[#E87A24]" />
                      Split Bill Between:
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSplitPeople(Math.max(1, splitPeople - 1))}
                        className="rounded bg-[#271E19] px-2 py-1 font-bold"
                      >
                        -
                      </button>
                      <span className="font-bold">{splitPeople} people</span>
                      <button
                        onClick={() => setSplitPeople(splitPeople + 1)}
                        className="rounded bg-[#271E19] px-2 py-1 font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#B8A99A]">Per Person Share:</span>
                    <span className="font-bold text-[#E87A24]">
                      Rs {(trackedOrder.totalAmount / splitPeople).toFixed(2)}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['UPI', 'CASH', 'CARD'] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => setSplitMethod(m)}
                        className={`rounded-lg py-2 text-xs font-bold ${
                          splitMethod === m
                            ? 'bg-[#E87A24] text-[#120E0C]'
                            : 'border border-[#FBF5EC]/15 bg-[#1C1512] text-[#FBF5EC]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={handleGenerateUpiQr}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E4D3B] py-2.5 text-xs font-bold text-[#FBF5EC]"
                  >
                    <QrCode className="h-4 w-4" />
                    {splitMethod === 'UPI' ? 'Generate UPI QR & Pay' : `Pay via ${splitMethod}`}
                  </button>

                  {upiQr && (
                    <div className="flex flex-col items-center gap-2 rounded-xl bg-[#FBF5EC] p-4 text-[#120E0C]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={upiQr} alt="UPI Payment QR" className="h-44 w-44" />
                      <p className="text-xs font-bold">
                        Scan with GPay / PhonePe / Paytm • Rs {(trackedOrder.totalAmount / splitPeople).toFixed(2)}
                      </p>
                      <button
                        onClick={handleConfirmSplitPayment}
                        className="w-full rounded-lg bg-[#E87A24] py-2 text-xs font-bold text-[#120E0C]"
                      >
                        Confirm Payment Received
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.section>
        )}

        {/* Search & Veg Filter */}
        <div className="flex gap-2">
          <div className="flex flex-1 items-center rounded-xl border border-[#FBF5EC]/10 bg-[#1C1512] px-3">
            <Search className="h-4 w-4 text-[#B8A99A]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Paneer Tikka, Biryani..."
              className="w-full bg-transparent px-2.5 py-2.5 text-sm text-[#FBF5EC] outline-none"
            />
          </div>
          <button
            onClick={() =>
              setVegOnly((prev) => (prev === 'ALL' ? 'VEG' : prev === 'VEG' ? 'NON_VEG' : 'ALL'))
            }
            className="flex items-center gap-1.5 rounded-xl border border-[#FBF5EC]/15 bg-[#1C1512] px-3.5 text-xs font-bold"
          >
            {vegOnly === 'VEG' ? (
              <>
                <Leaf className="h-4 w-4 text-emerald-400" /> Veg
              </>
            ) : vegOnly === 'NON_VEG' ? (
              <>
                <Flame className="h-4 w-4 text-red-400" /> Non-Veg
              </>
            ) : (
              'All'
            )}
          </button>
        </div>

        {/* Categories */}
        <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeCategory === cat
                  ? 'bg-[#E87A24] text-[#120E0C]'
                  : 'border border-[#FBF5EC]/10 bg-[#1C1512] text-[#B8A99A]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Dish Cards */}
        <div className="mt-4 space-y-3">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className={`flex gap-3.5 rounded-2xl border border-[#FBF5EC]/10 bg-[#1C1512] p-3.5 ${
                !item.isAvailable ? 'opacity-60' : ''
              }`}
            >
              {item.imageUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-24 w-24 shrink-0 rounded-xl object-cover"
                />
              )}
              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        item.isVeg ? 'bg-emerald-400' : 'bg-red-500'
                      }`}
                    />
                    <h3 className="font-display text-base font-semibold text-[#FBF5EC]">{item.name}</h3>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-[#B8A99A]">{item.description}</p>
                </div>

                <div className="mt-2 flex items-center justify-between">
                  <div>
                    <span className="text-sm font-bold text-[#E87A24]">Rs {item.price}</span>
                    <span className="ml-2 inline-flex items-center gap-1 text-[10px] text-[#B8A99A]">
                      <Clock className="h-3 w-3" /> {item.prepTimeMin}m
                    </span>
                  </div>
                  {item.isAvailable ? (
                    <button
                      onClick={() => openCustomize(item)}
                      className="rounded-xl bg-[#E87A24] px-4 py-1.5 text-xs font-bold text-[#120E0C] active:scale-95"
                    >
                      + Add
                    </button>
                  ) : (
                    <span className="rounded-lg bg-red-500/20 px-2.5 py-1 text-[11px] font-bold text-red-300">
                      SOLD OUT
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Sticky Cart Bar */}
      {cart.length > 0 && (
        <div className="fixed bottom-4 left-0 right-0 z-30 px-4">
          <button
            onClick={() => setCartOpen(true)}
            className="mx-auto flex w-full max-w-2xl items-center justify-between rounded-2xl bg-[#E87A24] px-5 py-3.5 text-[#120E0C] shadow-2xl shadow-[#E87A24]/30"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="h-5 w-5" />
              <span className="text-sm font-bold">
                {cart.reduce((s, c) => s + c.quantity, 0)} Items • Rs {grandTotal}
              </span>
            </div>
            <span className="text-xs font-extrabold uppercase tracking-wide">View Cart &amp; Order →</span>
          </button>
        </div>
      )}

      {/* Customization Modal */}
      <AnimatePresence>
        {modalItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 sm:items-center"
          >
            <div className="w-full max-w-md rounded-3xl border border-[#FBF5EC]/15 bg-[#1C1512] p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display text-xl font-bold">{modalItem.name}</h3>
                  <p className="text-xs text-[#E87A24]">Base Price: Rs {modalItem.price}</p>
                </div>
                <button onClick={() => setModalItem(null)} className="rounded-lg bg-[#271E19] p-1.5">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B8A99A]">
                  Customize Dish
                </p>
                {modalItem.customizations.map((c) => {
                  const checked = modalCustIds.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className="flex cursor-pointer items-center justify-between rounded-xl border border-[#FBF5EC]/10 bg-[#120E0C] px-3 py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setModalCustIds((prev) =>
                              checked ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                            )
                          }
                          className="accent-[#E87A24]"
                        />
                        <span>{c.name}</span>
                      </div>
                      <span className="text-xs font-semibold text-[#E87A24]">
                        {c.price > 0 ? `+Rs ${c.price}` : 'Free'}
                      </span>
                    </label>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center justify-between">
                <div className="flex items-center gap-3 rounded-xl bg-[#120E0C] px-3 py-2">
                  <button onClick={() => setModalQty(Math.max(1, modalQty - 1))}>
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="font-bold">{modalQty}</span>
                  <button onClick={() => setModalQty(modalQty + 1)}>
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <button
                  onClick={addToCart}
                  className="rounded-xl bg-[#E87A24] px-6 py-3 text-sm font-bold text-[#120E0C]"
                >
                  Add • Rs{' '}
                  {(modalItem.price +
                    modalItem.customizations
                      .filter((c) => modalCustIds.includes(c.id))
                      .reduce((s, c) => s + c.price, 0)) *
                    modalQty}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Checkout Drawer */}
      <AnimatePresence>
        {cartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 sm:items-center"
          >
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#FBF5EC]/15 bg-[#1C1512] p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold">Your Order</h3>
                <button onClick={() => setCartOpen(false)} className="rounded-lg bg-[#271E19] p-1.5">
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Order Type */}
              <div className="mt-4 grid grid-cols-3 gap-2">
                {(['DINE_IN', 'TAKEAWAY', 'DELIVERY'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setOrderType(t)}
                    className={`rounded-xl py-2 text-xs font-bold ${
                      orderType === t
                        ? 'bg-[#E87A24] text-[#120E0C]'
                        : 'border border-[#FBF5EC]/15 bg-[#120E0C] text-[#B8A99A]'
                    }`}
                  >
                    {t.replace('_', ' ')}
                  </button>
                ))}
              </div>

              {orderType === 'DINE_IN' && branch && (
                <div className="mt-3 flex items-center justify-between rounded-xl border border-[#FBF5EC]/10 bg-[#120E0C] px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5 text-[#B8A99A]">
                    <MapPin className="h-3.5 w-3.5 text-[#E87A24]" />
                    {coords ? `GPS Verified (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})` : geoStatus}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCoords({ lat: branch.latitude, lng: branch.longitude })}
                    className="font-semibold text-[#E87A24] hover:underline"
                  >
                    Use Table GPS
                  </button>
                </div>
              )}

              {orderType === 'DELIVERY' && (
                <input
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Delivery Address (e.g. Flat 12, MG Road)"
                  className="mt-3 w-full rounded-xl border border-[#FBF5EC]/15 bg-[#120E0C] px-3 py-2.5 text-sm outline-none"
                />
              )}

              <div className="mt-3 grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your Name (optional)"
                  className="rounded-xl border border-[#FBF5EC]/15 bg-[#120E0C] px-3 py-2 text-xs outline-none"
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="WhatsApp Phone (+91...)"
                  className="rounded-xl border border-[#FBF5EC]/15 bg-[#120E0C] px-3 py-2 text-xs outline-none"
                />
              </div>

              <div className="mt-4 space-y-2 border-t border-[#FBF5EC]/10 pt-3">
                {cart.map((c) => (
                  <div key={c.key} className="flex items-center justify-between text-sm">
                    <div>
                      <div className="font-semibold">
                        {c.quantity}x {c.menuItem.name}
                      </div>
                      {c.selectedCustomizations.length > 0 && (
                        <div className="text-[11px] text-[#B8A99A]">
                          {c.selectedCustomizations.map((x) => x.name).join(', ')}
                        </div>
                      )}
                    </div>
                    <span className="font-semibold">
                      Rs{' '}
                      {(c.menuItem.price +
                        c.selectedCustomizations.reduce((s, x) => s + x.price, 0)) *
                        c.quantity}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 space-y-1 border-t border-[#FBF5EC]/10 pt-3 text-xs text-[#B8A99A]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>Rs {subtotal}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST (5%)</span>
                  <span>Rs {gst}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-[#FBF5EC]">
                  <span>Grand Total</span>
                  <span className="text-[#E87A24]">Rs {grandTotal}</span>
                </div>
              </div>

              {orderError && (
                <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                  {orderError}
                </div>
              )}

              <button
                onClick={handlePlaceOrder}
                disabled={placing}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#E87A24] py-3.5 text-sm font-bold text-[#120E0C] disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {placing ? 'Sending to Kitchen...' : `Place Order • Rs ${grandTotal}`}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
