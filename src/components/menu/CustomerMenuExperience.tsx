'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  BellRing,
  ShoppingBag,
  MapPin,
  Plus,
  Minus,
  X,
  Clock,
  Sparkles,
  Leaf,
  Flame,
  Phone,
} from 'lucide-react';
import { SteamOverlay, TiltMenuCard } from '@/components/ui/LuxuryEffects';
import { trackEvent } from '@/components/Analytics';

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
  isSignature?: boolean;
  isAvailable: boolean;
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

export function CustomerMenuExperience({
  branchSlug,
  tableNum = 1,
  allowBranchSwitch = false,
}: {
  branchSlug: string;
  tableNum?: number;
  allowBranchSwitch?: boolean;
}) {
  const router = useRouter();
  const [activeSlug, setActiveSlug] = useState(branchSlug);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState('');
  const [restaurantName, setRestaurantName] = useState('Spice Garden');
  const [branch, setBranch] = useState<{
    id: string;
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    geoRadiusM: number;
  } | null>(null);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loyalty, setLoyalty] = useState<{
    clubName: string;
    stamps: number;
    target: number;
    reward: string;
  } | null>(null);
  const [vegOnly, setVegOnly] = useState<'ALL' | 'VEG' | 'NON_VEG'>('ALL');
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const [stampPhone, setStampPhone] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('restoLoyaltyPhone') || '';
    }
    return '';
  });
  const [stampPhoneInput, setStampPhoneInput] = useState('');
  const [loyaltyLoading, setLoyaltyLoading] = useState(false);

  const [modalItem, setModalItem] = useState<MenuItem | null>(null);
  const [modalQty, setModalQty] = useState(1);
  const [modalCustIds, setModalCustIds] = useState<string[]>([]);

  const [cart, setCart] = useState<CartItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(`restoCart:${branchSlug}:${tableNum}`);
        if (saved) return JSON.parse(saved) as CartItem[];
      } catch { }
    }
    return [];
  });
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`restoCart:${activeSlug}:${tableNum}`, JSON.stringify(cart));
      } catch { }
    }
  }, [cart, activeSlug, tableNum]);
  const [cartPulse, setCartPulse] = useState(false);
  const [orderType, setOrderType] = useState<'DINE_IN' | 'TAKEAWAY' | 'DELIVERY'>('DINE_IN');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<string>(() =>
    typeof navigator !== 'undefined' && !navigator.geolocation ? 'GPS unavailable' : 'Checking GPS...'
  );
  const [orderError, setOrderError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [waiterToast, setWaiterToast] = useState('');

  useEffect(() => {
    let active = true;
    const tokenParam =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('token')
        : null;
    const menuUrl = tokenParam
      ? `/api/menu/${activeSlug}?table=${tableNum}&token=${encodeURIComponent(tokenParam)}`
      : `/api/menu/${activeSlug}?table=${tableNum}`;
    fetch(menuUrl)
      .then(async (r) => {
        const data = await r.json();
        if (!active) return;
        if (!r.ok) {
          setDbError(data.error || 'Could not load menu');
        } else if (data.branch) {
          setDbError('');
          setBranch(data.branch);
          setRestaurantName(data.restaurant?.name || 'Spice Garden');
          setItems(data.items || []);
          if (data.loyalty) setLoyalty(data.loyalty);
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setDbError('Network error loading menu');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [activeSlug, tableNum]);

  async function lookupStamps(phone: string) {
    if (!phone || phone.length < 10) return;
    setLoyaltyLoading(true);
    const url = `/api/menu/${activeSlug}?table=${tableNum}&phone=${encodeURIComponent(phone)}`;
    const r = await fetch(url);
    if (r.ok) {
      const d = await r.json();
      if (d.loyalty) setLoyalty(d.loyalty);
    }
    setLoyaltyLoading(false);
  }

  // Loyalty: load phone from localStorage, then fetch personal stamp count
  useEffect(() => {
    if (!stampPhone || stampPhone.length < 10) return;
    let active = true;
    const url = `/api/menu/${activeSlug}?table=${tableNum}&phone=${encodeURIComponent(stampPhone)}`;
    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.loyalty) setLoyalty(d.loyalty);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [stampPhone, activeSlug, tableNum]);

  const handleStampPhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ph = stampPhoneInput.trim();
    if (!ph) return;
    if (typeof window !== 'undefined') localStorage.setItem('restoLoyaltyPhone', ph);
    setStampPhone(ph);
    await lookupStamps(ph);
  };

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoStatus('GPS locked');
      },
      () => {
        setGeoStatus('GPS denied — tap "Use Table GPS" for demo');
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
    setCartPulse(true);
    setTimeout(() => setCartPulse(false), 500);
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

    const qrToken =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('token')
        : null;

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
          qrToken,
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

      trackEvent('order_placed', { amount: data.order?.totalAmount ?? 0 });
      setCart([]);
      setCartOpen(false);
      router.push(`/track/${data.order.id}`);
    } catch {
      setOrderError('Network error placing order');
      setPlacing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#14110E] text-[#FFF9ED]">
        <div className="animate-pulse font-display text-xl gold-gradient-text">
          Loading {restaurantName} Royal Menu...
        </div>
      </div>
    );
  }

  if (dbError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#14110E] px-4 text-[#FFF9ED]">
        <div className="max-w-md rounded-2xl border border-[#D4AF37]/35 bg-[#1E1914] p-6 text-center">
          <h2 className="font-display text-xl font-bold text-[#D4AF37]">Menu Unavailable</h2>
          <p className="mt-2 text-xs text-[#D6C7AE]">{dbError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#14110E] pb-28 text-[#FFF9ED]">
      <header className="sticky top-0 z-30 border-b border-[#D4AF37]/20 bg-[#14110E]/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 overflow-hidden rounded-lg border border-[#D4AF37]/50 bg-black shadow-[0_0_12px_rgba(212,175,55,0.3)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.webp" alt="RestoNexa" width={36} height={36} className="h-full w-full object-cover" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-[#FFF9ED]">{restaurantName}</h1>
              <p className="text-[11px] text-[#D6C7AE]">
                {branch?.name} • <span className="font-semibold text-[#D4AF37]">Table #{tableNum}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/reserve"
              className="rounded-full border border-[#D4AF37]/40 bg-[#1E1914] px-3 py-2 text-[11px] font-semibold text-[#D4AF37] hover:border-[#D4AF37] hover:text-[#FFF9ED]"
            >
              Book Table
            </Link>
            <Link
              href="/my-orders"
              className="rounded-full border border-[#D4AF37]/30 bg-[#1E1914] px-3 py-2 text-[11px] font-semibold text-[#D6C7AE] hover:border-[#D4AF37] hover:text-[#FFF9ED]"
            >
              My Orders
            </Link>
            <button
              onClick={handleWaiterCall}
              className="flex items-center gap-1.5 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-3.5 py-2 text-xs font-bold text-[#D4AF37] active:scale-95"
            >
              <BellRing className="h-4 w-4" />
              Waiter Bulayein
            </button>
          </div>
        </div>

        {allowBranchSwitch && (
          <div className="mx-auto mt-2.5 flex max-w-2xl gap-2">
            {[
              { slug: 'purani-branch', label: 'Purani Branch' },
              { slug: 'mall-branch', label: 'Mall Branch' },
            ].map((b) => (
              <button
                key={b.slug}
                onClick={() => {
                  setLoading(true);
                  setActiveSlug(b.slug);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${activeSlug === b.slug
                  ? 'bg-[#D4AF37] text-[#14110E]'
                  : 'border border-[#D4AF37]/20 bg-[#1E1914] text-[#D6C7AE]'
                  }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        )}

        {waiterToast && (
          <div className="mx-auto mt-2 max-w-2xl rounded-xl bg-[#1E1914] px-3 py-2 text-center text-xs font-semibold text-[#FFF9ED]">
            {waiterToast}
          </div>
        )}
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-4">
        {/* Loyalty Stamp Card — Spice Garden Club */}
        {loyalty && (
          <div className="mb-4 rounded-2xl border border-[#D4AF37]/40 bg-[#1E1914] p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#D4AF37]">
                  {loyalty.clubName}
                </div>
                <div className="font-display text-base font-bold text-[#FFF9ED]">
                  {loyalty.stamps % loyalty.target}/{loyalty.target} Stamps • {loyalty.reward}
                </div>
              </div>
              <span className="rounded-full bg-[#D4AF37] px-2.5 py-1 text-[11px] font-bold text-[#14110E]">
                1 Bill = 1 Stamp
              </span>
            </div>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {Array.from({ length: loyalty.target }).map((_, idx) => {
                const filled = idx < (loyalty.stamps % loyalty.target || (loyalty.stamps > 0 ? loyalty.target : 0));
                return (
                  <div
                    key={idx}
                    className={`flex h-8 items-center justify-center rounded-lg border text-xs font-bold ${filled
                      ? 'border-[#D4AF37] bg-[#D4AF37] text-[#14110E]'
                      : 'border-[#D4AF37]/25 bg-[#14110E] text-[#D6C7AE]'
                      }`}
                  >
                    {filled ? '★' : idx + 1}
                  </div>
                );
              })}
            </div>
            {/* Phone lookup for personal stamps */}
            {!stampPhone ? (
              <form onSubmit={handleStampPhoneSubmit} className="mt-3 flex gap-2">
                <div className="flex flex-1 items-center rounded-xl border border-[#D4AF37]/30 bg-[#14110E] px-3 py-2 gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                  <input
                    type="tel"
                    value={stampPhoneInput}
                    onChange={(e) => setStampPhoneInput(e.target.value)}
                    placeholder="Check My Stamps (phone)"
                    className="w-full bg-transparent text-xs text-[#FFF9ED] outline-none placeholder:text-[#D6C7AE]/60"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loyaltyLoading}
                  className="rounded-xl bg-[#D4AF37] px-3 py-2 text-xs font-bold text-[#14110E]"
                >
                  {loyaltyLoading ? '...' : 'Go'}
                </button>
              </form>
            ) : (
              <p className="mt-2 text-[10px] text-[#D6C7AE]">
                Stamps for {stampPhone} •{' '}
                <button
                  onClick={() => { setStampPhone(''); setStampPhoneInput(''); }}
                  className="text-[#D4AF37] underline"
                >
                  Change
                </button>
              </p>
            )}
          </div>
        )}

        <div className="flex gap-2">
          <div className="flex flex-1 items-center rounded-xl border border-[#D4AF37]/20 bg-[#1E1914] px-3">
            <Search className="h-4 w-4 text-[#D6C7AE]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Paneer Tikka, Biryani..."
              className="w-full bg-transparent px-2.5 py-2.5 text-sm text-[#FFF9ED] outline-none"
            />
          </div>
          <button
            onClick={() =>
              setVegOnly((prev) => (prev === 'ALL' ? 'VEG' : prev === 'VEG' ? 'NON_VEG' : 'ALL'))
            }
            className="flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/25 bg-[#1E1914] px-3.5 text-xs font-bold"
          >
            {vegOnly === 'VEG' ? (
              <>
                <Leaf className="h-4 w-4 text-[#D4AF37]" /> Veg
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

        <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${activeCategory === cat
                ? 'bg-[#D4AF37] text-[#14110E]'
                : 'border border-[#D4AF37]/15 bg-[#1E1914] text-[#D6C7AE]'
                }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3.5">
          {filteredItems.map((item) => (
            <TiltMenuCard
              key={item.id}
              className={`flex gap-3.5 rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-3.5 hover:border-[#D4AF37]/55 ${!item.isAvailable ? 'opacity-60' : ''
                }`}
            >
              {item.imageUrl && (
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    loading="lazy"
                    width={96}
                    height={96}
                    className="h-full w-full object-cover"
                  />
                  {item.isAvailable && item.category !== 'Desserts' && item.category !== 'Sides' && (
                    <SteamOverlay />
                  )}
                </div>
              )}
              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${item.isVeg ? 'bg-emerald-400' : 'bg-red-500'
                        }`}
                    />
                    <h3 className="font-display text-base font-semibold text-[#FFF9ED]">{item.name}</h3>
                    {item.isSignature && (
                      <span className="rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-2 py-0.5 text-[10px] font-bold text-[#D4AF37]">
                        ⭐ Signature
                      </span>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-[#D6C7AE]">{item.description}</p>
                </div>

                <div className="mt-2 flex items-center justify-between">
                  <div>
                    <span className="text-sm font-bold text-[#D4AF37]">Rs {item.price}</span>
                    <span className="ml-2 inline-flex items-center gap-1 text-[10px] text-[#D6C7AE]">
                      <Clock className="h-3 w-3" /> {item.prepTimeMin}m
                    </span>
                  </div>
                  {item.isAvailable ? (
                    <button
                      onClick={() => openCustomize(item)}
                      className="rounded-xl bg-[#D4AF37] px-4 py-1.5 text-xs font-bold text-[#14110E] active:scale-95"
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
            </TiltMenuCard>
          ))}
        </div>
      </main>

      {cart.length > 0 && (
        <div className="fixed bottom-4 left-0 right-0 z-30 px-4">
          <motion.button
            animate={cartPulse ? { scale: [1, 1.05, 1] } : {}}
            onClick={() => setCartOpen(true)}
            className="mx-auto flex w-full max-w-2xl items-center justify-between rounded-2xl bg-[#D4AF37] px-5 py-3.5 text-[#14110E] shadow-2xl shadow-[#D4AF37]/30"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="h-5 w-5" />
              <span className="text-sm font-bold">
                {cart.reduce((s, c) => s + c.quantity, 0)} Items • Rs {grandTotal}
              </span>
            </div>
            <span className="text-xs font-extrabold uppercase tracking-wide">View Cart &amp; Order →</span>
          </motion.button>
        </div>
      )}

      {/* Customization Modal */}
      <AnimatePresence>
        {modalItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 sm:items-center"
          >
            <div className="w-full max-w-md rounded-3xl border border-[#D4AF37]/30 bg-[#1E1914] p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display text-xl font-bold">{modalItem.name}</h3>
                  <p className="text-xs text-[#D4AF37]">Base Price: Rs {modalItem.price}</p>
                </div>
                <button onClick={() => setModalItem(null)} className="rounded-lg bg-[#28211A] p-1.5">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#D6C7AE]">
                  Customize Dish
                </p>
                {modalItem.customizations.map((c) => {
                  const checked = modalCustIds.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className="flex cursor-pointer items-center justify-between rounded-xl border border-[#D4AF37]/15 bg-[#14110E] px-3 py-2.5 text-sm"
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
                          className="accent-[#D4AF37]"
                        />
                        <span>{c.name}</span>
                      </div>
                      <span className="text-xs font-semibold text-[#D4AF37]">
                        {c.price > 0 ? `+Rs ${c.price}` : 'Free'}
                      </span>
                    </label>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center justify-between">
                <div className="flex items-center gap-3 rounded-xl bg-[#14110E] px-3 py-2">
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
                  className="rounded-xl bg-[#D4AF37] px-6 py-3 text-sm font-bold text-[#14110E]"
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
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#D4AF37]/30 bg-[#1E1914] p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold">Your Order</h3>
                <button onClick={() => setCartOpen(false)} className="rounded-lg bg-[#28211A] p-1.5">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {(['DINE_IN', 'TAKEAWAY', 'DELIVERY'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setOrderType(t)}
                    className={`rounded-xl py-2 text-xs font-bold ${orderType === t
                      ? 'bg-[#D4AF37] text-[#14110E]'
                      : 'border border-[#D4AF37]/20 bg-[#14110E] text-[#D6C7AE]'
                      }`}
                  >
                    {t.replace('_', ' ')}
                  </button>
                ))}
              </div>

              {orderType === 'DINE_IN' && branch && (
                <div className="mt-3 flex items-center justify-between rounded-xl border border-[#D4AF37]/15 bg-[#14110E] px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5 text-[#D6C7AE]">
                    <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" />
                    {coords ? `GPS Verified (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})` : geoStatus}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCoords({ lat: branch.latitude, lng: branch.longitude })}
                    className="font-semibold text-[#D4AF37] hover:underline"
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
                  className="mt-3 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2.5 text-sm outline-none"
                />
              )}

              <div className="mt-3 grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your Name (optional)"
                  className="rounded-xl border border-[#D4AF37]/20 bg-[#14110E] px-3 py-2 text-xs outline-none"
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="WhatsApp Phone (+91...)"
                  className="rounded-xl border border-[#D4AF37]/20 bg-[#14110E] px-3 py-2 text-xs outline-none"
                />
              </div>

              <div className="mt-4 space-y-2 border-t border-[#D4AF37]/15 pt-3">
                {cart.map((c) => (
                  <div key={c.key} className="flex items-center justify-between text-sm">
                    <div>
                      <div className="font-semibold">
                        {c.quantity}x {c.menuItem.name}
                      </div>
                      {c.selectedCustomizations.length > 0 && (
                        <div className="text-[11px] text-[#D6C7AE]">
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

              <div className="mt-4 space-y-1 border-t border-[#D4AF37]/15 pt-3 text-xs text-[#D6C7AE]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>Rs {subtotal}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST (5%)</span>
                  <span>Rs {gst}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-[#FFF9ED]">
                  <span>Grand Total</span>
                  <span className="text-[#D4AF37]">Rs {grandTotal}</span>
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
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] py-3.5 text-sm font-bold text-[#14110E] disabled:opacity-50"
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
