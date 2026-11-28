'use client';

import { useEffect, useState, useCallback } from 'react';
import { Navbar } from '@/components/ui/Navbar';
import {
  IndianRupee,
  TrendingUp,
  Award,
  AlertTriangle,
  Package,
  Store,
  QrCode,
  Send,
  Plus,
  MoonStar,
  SlidersHorizontal,
} from 'lucide-react';

type Tab = 'overview' | 'night' | 'menu' | 'stock' | 'qr' | 'automation';

interface DashboardData {
  restaurant: { id: string; name: string; razorpayMode: string } | null;
  branches: Array<{
    id: string;
    name: string;
    slug: string;
    gstNumber: string | null;
    upiId: string | null;
    cashDrawer: number;
    tables: Array<{ id: string; tableNumber: number; status: string }>;
    qrCodes: Array<{ id: string; tableId: string; targetUrl: string; qrDataUrl: string | null; scans: number }>;
    stockItems: Array<{ id: string; name: string; unit: string; quantity: number; minThreshold: number }>;
  }>;
  summary: {
    totalSale: number;
    cashSale: number;
    upiSale: number;
    cardSale: number;
    topDishes: Array<{ name: string; plates: number }>;
    fastestStaff: { name: string; avgServeMin: number; ordersHandled: number } | null;
    unbilledCount: number;
    lowStockCount: number;
  };
  unbilledOrders: Array<{ id: string; orderNumber: number; totalAmount: number; status: string }>;
  lowStockAlerts: Array<{ id: string; name: string; quantity: number; minThreshold: number; unit: string; branchName: string }>;
  staffPerformance: Array<{ id: string; name: string; role: string; avgServeMin: number; ordersHandled: number }>;
  nightClosing: {
    combinedTotal: number;
    branchZReports: Array<{
      branchId: string;
      branchName: string;
      gstNumber: string | null;
      upiId: string | null;
      cashDrawer: number;
      totalSale: number;
      cashSale: number;
      upiSale: number;
      cardSale: number;
    }>;
  };
}

interface MenuItemAdmin {
  id: string;
  name: string;
  category: string;
  price: number;
  isAvailable: boolean;
  branchOverride: Array<{ branchId: string; price: number | null; isAvailable: boolean | null }>;
}

interface Campaign {
  id: string;
  name: string;
  type: string;
  message: string;
  promoCode: string | null;
  sentCount: number;
}

export default function OwnerDashboardPage() {
  const [tab, setTab] = useState<Tab>('overview');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [data, setData] = useState<DashboardData | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItemAdmin[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [toast, setToast] = useState('');

  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchAddr, setNewBranchAddr] = useState('');
  const [waText, setWaText] = useState('2 Chicken Biryani, 1 Boondi Raita, Delivery');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const reloadAll = useCallback(async () => {
    const q = selectedBranchId ? `?branchId=${selectedBranchId}` : '';
    const [dRes, mRes, cRes] = await Promise.all([
      fetch(`/api/owner/dashboard${q}`),
      fetch('/api/menu/manage'),
      fetch('/api/automation/campaigns'),
    ]);
    if (dRes.ok) setData(await dRes.json());
    if (mRes.ok) {
      const m = await mRes.json();
      setMenuItems(m.items || []);
    }
    if (cRes.ok) {
      const c = await cRes.json();
      setCampaigns(c.campaigns || []);
    }
  }, [selectedBranchId]);

  useEffect(() => {
    let active = true;
    const q = selectedBranchId ? `?branchId=${selectedBranchId}` : '';
    Promise.all([
      fetch(`/api/owner/dashboard${q}`).then((r) => (r.ok ? r.json() : null)),
      fetch('/api/menu/manage').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/automation/campaigns').then((r) => (r.ok ? r.json() : null)),
    ]).then(([d, m, c]) => {
      if (!active) return;
      if (d) setData(d);
      if (m) setMenuItems(m.items || []);
      if (c) setCampaigns(c.campaigns || []);
    });
    return () => {
      active = false;
    };
  }, [selectedBranchId]);

  const toggleRazorpayMode = async () => {
    const nextMode = data?.restaurant?.razorpayMode === 'live' ? 'test' : 'live';
    await fetch('/api/branches', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ razorpayMode: nextMode }),
    });
    showToast(`Razorpay switched to ${nextMode.toUpperCase()} mode`);
    reloadAll();
  };

  const updateOverride = async (
    branchId: string,
    menuItemId: string,
    payload: { price?: number; isAvailable?: boolean }
  ) => {
    await fetch('/api/menu/manage', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ branchId, menuItemId, ...payload }),
    });
    showToast('Branch menu override saved!');
    reloadAll();
  };

  const updateStock = async (stockItemId: string, quantity: number) => {
    await fetch('/api/stock', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stockItemId, quantity }),
    });
    showToast('Stock updated!');
    reloadAll();
  };

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/branches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newBranchName,
        address: newBranchAddr,
        cloneFromBranchId: data?.branches[0]?.id,
      }),
    });
    if (res.ok) {
      setNewBranchName('');
      setNewBranchAddr('');
      showToast('New branch created with cloned menu & QR codes!');
      reloadAll();
    }
  };

  const triggerCampaign = async (campaignId: string) => {
    const res = await fetch('/api/automation/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ campaignId }),
    });
    const d = await res.json();
    showToast(`Dispatched WhatsApp campaign to ${d.dispatched ?? 0} customers!`);
    reloadAll();
  };

  const simulateWhatsAppOrder = async () => {
    const res = await fetch('/api/webhooks/whatsapp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        branchSlug: data?.branches[0]?.slug || 'purani-branch',
        phone: '+919845012345',
        customerName: 'WhatsApp Demo Guest',
        message: waText,
        address: 'Flat 12, MG Road',
      }),
    });
    const d = await res.json();
    if (res.ok) {
      showToast(`WhatsApp Order #${d.order?.orderNumber} created and sent to KDS!`);
      reloadAll();
    } else {
      showToast(d.error || 'Could not parse WhatsApp order');
    }
  };

  return (
    <div className="min-h-screen bg-[#070605] text-[#FAF4E8]">
      <Navbar title="Owner OS" />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Top Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold gold-gradient-text">
              {data?.restaurant?.name || 'Spice Garden'} — Multi-Branch Control
            </h1>
            <p className="text-xs text-[#B6A88E]">
              Ek Login Se Saari Branches • Live Sales, Leakage Control &amp; Night Closing
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="rounded-xl border border-[#D9A441]/25 bg-[#110E0B] px-3.5 py-2 text-xs font-semibold text-[#FAF4E8]"
            >
              <option value="">All Branches Combined</option>
              {data?.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            <button
              onClick={toggleRazorpayMode}
              className={`rounded-xl border px-3.5 py-2 text-xs font-bold ${
                data?.restaurant?.razorpayMode === 'live'
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-[#D9A441]/45 bg-[#D9A441]/15 text-[#F3C669]'
              }`}
            >
              Razorpay: {(data?.restaurant?.razorpayMode || 'test').toUpperCase()} MODE
            </button>
          </div>
        </div>

        {toast && (
          <div className="mt-4 rounded-xl bg-[#1E4D3B] px-4 py-2.5 text-xs font-semibold text-emerald-200">
            {toast}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="mt-6 flex gap-2 overflow-x-auto border-b border-[#D9A441]/15 pb-3">
          {[
            { id: 'overview', label: 'Live Overview', icon: TrendingUp },
            { id: 'night', label: 'Night Closing (Z-Report)', icon: MoonStar },
            { id: 'menu', label: 'Menu Sync & Overrides', icon: SlidersHorizontal },
            { id: 'stock', label: 'Stock & Auto-86', icon: Package },
            { id: 'qr', label: 'Table QR & Branches', icon: QrCode },
            { id: 'automation', label: 'n8n & WhatsApp', icon: Send },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as Tab)}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-gradient-to-r from-[#F3C669] to-[#D9A441] text-[#070605]'
                  : 'bg-[#110E0B] text-[#B6A88E] hover:text-[#FAF4E8]'
              }`}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: OVERVIEW */}
        {tab === 'overview' && data && (
          <div className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#D9A441]/20 bg-[#110E0B] p-5">
                <div className="flex items-center justify-between text-xs text-[#B6A88E]">
                  <span>Today Total Sale</span>
                  <IndianRupee className="h-4 w-4 text-[#D9A441]" />
                </div>
                <div className="font-display mt-2 text-3xl font-bold text-[#FAF4E8]">
                  Rs {data.summary.totalSale.toLocaleString('en-IN')}
                </div>
                <div className="mt-2 flex gap-3 text-[11px] text-[#B6A88E]">
                  <span>UPI: Rs {data.summary.upiSale.toLocaleString('en-IN')}</span>
                  <span>Cash: Rs {data.summary.cashSale.toLocaleString('en-IN')}</span>
                  <span>Card: Rs {data.summary.cardSale.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="rounded-2xl border border-[#D9A441]/20 bg-[#110E0B] p-5">
                <div className="flex items-center justify-between text-xs text-[#B6A88E]">
                  <span>Top Selling Dish</span>
                  <TrendingUp className="h-4 w-4 text-emerald-400" />
                </div>
                <div className="font-display mt-2 text-xl font-bold">
                  {data.summary.topDishes[0]?.name || 'Chicken Biryani'}
                </div>
                <div className="mt-1 text-xs text-[#F3C669]">
                  {data.summary.topDishes[0]?.plates || 0} plates sold today
                </div>
              </div>

              <div className="rounded-2xl border border-[#D9A441]/20 bg-[#110E0B] p-5">
                <div className="flex items-center justify-between text-xs text-[#B6A88E]">
                  <span>Fastest Staff</span>
                  <Award className="h-4 w-4 text-[#D9A441]" />
                </div>
                <div className="font-display mt-2 text-xl font-bold">
                  {data.summary.fastestStaff?.name || 'Waiter Ali'}
                </div>
                <div className="mt-1 text-xs text-emerald-400">
                  {data.summary.fastestStaff?.avgServeMin || 6} min avg •{' '}
                  {data.summary.fastestStaff?.ordersHandled || 0} orders
                </div>
              </div>

              <div className="rounded-2xl border border-[#D9A441]/35 bg-[#110E0B] p-5">
                <div className="flex items-center justify-between text-xs text-[#F3C669]">
                  <span>Leakage &amp; Stock Alerts</span>
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div className="mt-2 text-sm font-bold text-[#FAF4E8]">
                  {data.summary.unbilledCount} Unbilled Kitchen Orders
                </div>
                <div className="mt-1 text-xs text-red-400">
                  {data.summary.lowStockCount} Low Stock Ingredients (&lt; threshold)
                </div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#D9A441]/15 bg-[#110E0B] p-5">
                <h3 className="font-display text-lg font-semibold">Live Table Status</h3>
                <div className="mt-4 space-y-4">
                  {data.branches.map((b) => (
                    <div key={b.id}>
                      <div className="text-xs font-bold uppercase tracking-wider text-[#F3C669]">
                        {b.name}
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                        {b.tables.map((t) => (
                          <div
                            key={t.id}
                            className={`rounded-xl border p-2.5 text-center text-xs ${
                              t.status === 'OCCUPIED'
                                ? 'border-[#D9A441]/50 bg-[#D9A441]/15 text-[#F3C669]'
                                : t.status === 'BILL_PENDING'
                                ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                                : 'border-[#1E4D3B] bg-[#1E4D3B]/30 text-emerald-300'
                            }`}
                          >
                            <div className="font-bold">T{t.tableNumber}</div>
                            <div className="text-[10px]">{t.status}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#D9A441]/15 bg-[#110E0B] p-5">
                <h3 className="font-display text-lg font-semibold">Staff Performance &amp; Leakage</h3>
                <div className="mt-3 space-y-2">
                  {data.staffPerformance.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-xl bg-[#070605] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#FAF4E8]">{s.name}</span>
                        <span className="ml-2 text-[#B6A88E]">({s.role})</span>
                      </div>
                      <div className="text-right">
                        <span className="font-semibold text-[#F3C669]">{s.avgServeMin} min avg</span>
                        <span className="ml-3 text-[#B6A88E]">{s.ordersHandled} orders</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: NIGHT CLOSING VIEW */}
        {tab === 'night' && data && (
          <div className="mt-6 space-y-6">
            <div className="rounded-3xl border border-[#D9A441]/40 bg-gradient-to-r from-[#110E0B] to-[#1A1510] p-6">
              <div className="text-xs font-bold uppercase tracking-wider text-[#F3C669]">
                Combined Night Closing Total
              </div>
              <div className="font-display mt-2 text-4xl font-bold gold-gradient-text">
                Rs {data.nightClosing.combinedTotal.toLocaleString('en-IN')}
              </div>
              <p className="mt-1 text-xs text-[#B6A88E]">
                {data.nightClosing.branchZReports
                  .map((r) => `${r.branchName} Rs ${r.totalSale.toLocaleString('en-IN')}`)
                  .join(' + ')}
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {data.nightClosing.branchZReports.map((z) => (
                <div key={z.branchId} className="rounded-2xl border border-[#D9A441]/20 bg-[#110E0B] p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xl font-bold">{z.branchName} Z-Report</h3>
                    <span className="rounded-full bg-[#D9A441]/15 px-3 py-1 text-xs font-bold text-[#F3C669]">
                      Rs {z.totalSale.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="mt-3 space-y-1.5 text-xs text-[#B6A88E]">
                    <div>GSTIN: {z.gstNumber || 'Not set'}</div>
                    <div>UPI ID: {z.upiId || 'Not set'}</div>
                    <div className="pt-2 flex justify-between text-[#FAF4E8]">
                      <span>UPI Sales</span>
                      <span>Rs {z.upiSale.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-[#FAF4E8]">
                      <span>Cash Sales (Drawer: Rs {z.cashDrawer.toLocaleString('en-IN')})</span>
                      <span>Rs {z.cashSale.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-[#FAF4E8]">
                      <span>Card Sales</span>
                      <span>Rs {z.cardSale.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: MENU SYNC & BRANCH OVERRIDES */}
        {tab === 'menu' && data && (
          <div className="mt-6 space-y-4">
            <p className="text-xs text-[#B6A88E]">
              Override prices or mark dishes SOLD OUT per branch (e.g. Paneer Tikka Rs 320 at Purani, Rs 340 at Mall).
            </p>
            <div className="overflow-x-auto rounded-2xl border border-[#D9A441]/15 bg-[#110E0B]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#D9A441]/15 bg-[#1A1510] text-[#B6A88E]">
                  <tr>
                    <th className="p-3.5">Dish</th>
                    <th className="p-3.5">Base Price</th>
                    {data.branches.map((b) => (
                      <th key={b.id} className="p-3.5">
                        {b.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9A441]/10">
                  {menuItems.map((item) => (
                    <tr key={item.id}>
                      <td className="p-3.5 font-semibold text-[#FAF4E8]">{item.name}</td>
                      <td className="p-3.5 text-[#B6A88E]">Rs {item.price}</td>
                      {data.branches.map((b) => {
                        const ov = item.branchOverride.find((o) => o.branchId === b.id);
                        const effPrice = ov?.price ?? item.price;
                        const effAvail = ov?.isAvailable ?? item.isAvailable;
                        return (
                          <td key={b.id} className="p-3.5">
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                defaultValue={effPrice}
                                onBlur={(e) => {
                                  const val = parseFloat(e.target.value);
                                  if (!isNaN(val) && val !== effPrice) {
                                    updateOverride(b.id, item.id, { price: val });
                                  }
                                }}
                                className="w-20 rounded-lg border border-[#D9A441]/25 bg-[#070605] px-2 py-1 text-xs"
                              />
                              <button
                                onClick={() =>
                                  updateOverride(b.id, item.id, { isAvailable: !effAvail })
                                }
                                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                                  effAvail
                                    ? 'bg-[#1E4D3B] text-emerald-200'
                                    : 'bg-red-500/20 text-red-300'
                                }`}
                              >
                                {effAvail ? 'Available' : 'SOLD OUT'}
                              </button>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: STOCK MANAGEMENT */}
        {tab === 'stock' && data && (
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {data.branches.map((b) => (
              <div key={b.id} className="rounded-2xl border border-[#D9A441]/15 bg-[#110E0B] p-5">
                <h3 className="font-display text-lg font-bold text-[#F3C669]">{b.name} Inventory</h3>
                <div className="mt-4 space-y-2.5">
                  {b.stockItems.map((s) => {
                    const isLow = s.quantity < s.minThreshold;
                    return (
                      <div
                        key={s.id}
                        className={`flex items-center justify-between rounded-xl border p-3 text-xs ${
                          isLow ? 'border-red-500/50 bg-red-500/10' : 'border-[#D9A441]/10 bg-[#070605]'
                        }`}
                      >
                        <div>
                          <div className="font-bold">{s.name}</div>
                          <div className="text-[11px] text-[#B6A88E]">
                            Min: {s.minThreshold} {s.unit} {isLow && '• LOW STOCK ALERT'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateStock(s.id, Math.max(0, s.quantity - 1))}
                            className="rounded bg-[#1A1510] px-2.5 py-1 font-bold"
                          >
                            -1
                          </button>
                          <span className="w-16 text-center font-bold">
                            {s.quantity} {s.unit}
                          </span>
                          <button
                            onClick={() => updateStock(s.id, s.quantity + 1)}
                            className="rounded bg-[#1E4D3B] px-2.5 py-1 font-bold"
                          >
                            +1
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 5: QR CODES & ADD BRANCH */}
        {tab === 'qr' && data && (
          <div className="mt-6 space-y-6">
            <form
              onSubmit={handleAddBranch}
              className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#D9A441]/20 bg-[#110E0B] p-5"
            >
              <div className="flex-1 min-w-[180px]">
                <label className="text-xs text-[#B6A88E]">New Branch Name</label>
                <input
                  required
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  placeholder="e.g. Indiranagar Branch"
                  className="mt-1 w-full rounded-xl border border-[#D9A441]/25 bg-[#070605] px-3 py-2 text-xs"
                />
              </div>
              <div className="flex-1 min-w-[220px]">
                <label className="text-xs text-[#B6A88E]">Address</label>
                <input
                  required
                  value={newBranchAddr}
                  onChange={(e) => setNewBranchAddr(e.target.value)}
                  placeholder="100ft Road, Indiranagar"
                  className="mt-1 w-full rounded-xl border border-[#D9A441]/25 bg-[#070605] px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F3C669] to-[#D9A441] px-5 py-2.5 text-xs font-bold text-[#070605]"
              >
                <Plus className="h-4 w-4" /> 1-Click Add Branch &amp; Clone Menu
              </button>
            </form>

            {data.branches.map((b) => (
              <div key={b.id} className="rounded-2xl border border-[#D9A441]/15 bg-[#110E0B] p-5">
                <div className="flex items-center gap-2">
                  <Store className="h-4 w-4 text-[#D9A441]" />
                  <h3 className="font-display text-lg font-bold">{b.name} — Scannable Table QRs</h3>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                  {b.qrCodes.map((qr, i) => (
                    <div
                      key={qr.id}
                      className="flex flex-col items-center rounded-xl bg-[#FAF4E8] p-3 text-[#070605]"
                    >
                      {qr.qrDataUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={qr.qrDataUrl} alt={`Table ${i + 1} QR`} className="h-28 w-28" />
                      )}
                      <div className="mt-1 text-xs font-bold">Table #{i + 1}</div>
                      <div className="text-[10px] text-neutral-600">{qr.scans} scans</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 6: N8N & WHATSAPP AUTOMATION */}
        {tab === 'automation' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#D9A441]/15 bg-[#110E0B] p-5">
              <h3 className="font-display text-lg font-bold">WhatsApp Marketing Campaigns</h3>
              <div className="mt-4 space-y-3">
                {campaigns.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-[#D9A441]/15 bg-[#070605] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#F3C669]">{c.name}</span>
                      <span className="text-[#B6A88E]">Sent: {c.sentCount}</span>
                    </div>
                    <p className="mt-1.5 text-[#FAF4E8]/90">&ldquo;{c.message}&rdquo;</p>
                    <button
                      onClick={() => triggerCampaign(c.id)}
                      className="mt-3 rounded-lg bg-[#1E4D3B] px-3 py-1.5 text-[11px] font-bold text-emerald-200"
                    >
                      Run Campaign Now
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#D9A441]/15 bg-[#110E0B] p-5">
              <h3 className="font-display text-lg font-bold">WhatsApp Order Bot Simulator</h3>
              <p className="mt-1 text-xs text-[#B6A88E]">
                Test natural language WhatsApp ordering that feeds directly into the Live KDS queue.
              </p>
              <textarea
                rows={3}
                value={waText}
                onChange={(e) => setWaText(e.target.value)}
                className="mt-3 w-full rounded-xl border border-[#D9A441]/25 bg-[#070605] p-3 text-sm outline-none"
              />
              <button
                onClick={simulateWhatsAppOrder}
                className="mt-3 flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F3C669] to-[#D9A441] px-5 py-2.5 text-xs font-bold text-[#070605]"
              >
                <Send className="h-4 w-4" /> Send WhatsApp Order to KDS
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
