'use client';

import { useEffect, useState, useCallback } from 'react';
import { Navbar } from '@/components/ui/Navbar';
import { useAuthGuard } from '@/components/auth/AuthGuard';
import { Package, Plus, SlidersHorizontal } from 'lucide-react';

interface BranchInfo {
  id: string;
  name: string;
  stockItems: Array<{
    id: string;
    name: string;
    unit: string;
    quantity: number;
    minThreshold: number;
  }>;
}

interface MenuItemAdmin {
  id: string;
  name: string;
  category: string;
  price: number;
  isAvailable: boolean;
  branchOverride: Array<{ branchId: string; price: number | null; isAvailable: boolean | null }>;
}

export default function MenuManagerPage() {
  useAuthGuard(['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN']);
  const [branches, setBranches] = useState<BranchInfo[]>([]);
  const [items, setItems] = useState<MenuItemAdmin[]>([]);
  const [dishName, setDishName] = useState('');
  const [dishCategory, setDishCategory] = useState('Mains');
  const [dishPrice, setDishPrice] = useState('320');
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const reload = useCallback(async () => {
    const [dRes, mRes] = await Promise.all([
      fetch('/api/owner/dashboard'),
      fetch('/api/menu/manage'),
    ]);
    if (dRes.ok) {
      const d = await dRes.json();
      setBranches(d.branches || []);
    }
    if (mRes.ok) {
      const m = await mRes.json();
      setItems(m.items || []);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/owner/dashboard').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/menu/manage').then((r) => (r.ok ? r.json() : null)),
    ]).then(([d, m]) => {
      if (!active) return;
      if (d) setBranches(d.branches || []);
      if (m) setItems(m.items || []);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleCreateDish = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/menu/manage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: dishName,
        category: dishCategory,
        price: parseFloat(dishPrice) || 250,
        branchIds: branches.map((b) => b.id),
      }),
    });
    if (res.ok) {
      setDishName('');
      showToast('Dish created & synced to all branches!');
      reload();
    }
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
    showToast('Branch override updated!');
    reload();
  };

  const updateStock = async (stockItemId: string, quantity: number) => {
    await fetch('/api/stock', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stockItemId, quantity }),
    });
    showToast('Stock updated!');
    reload();
  };

  return (
    <div className="min-h-screen bg-[#14110E] text-[#FFF9ED]">
      <Navbar title="Menu & Stock Manager" />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold gold-gradient-text">
            Menu Sync, Branch Overrides &amp; Stock Control
          </h1>
          <p className="text-xs text-[#D6C7AE]">
            Create once &amp; push to all branches, set branch-specific prices, or auto-86 dishes when stock runs out.
          </p>
        </div>

        {toast && (
          <div className="rounded-xl bg-[#0B3D2E] px-4 py-2.5 text-xs font-semibold text-emerald-200">
            {toast}
          </div>
        )}

        {/* Add Dish & Sync */}
        <form
          onSubmit={handleCreateDish}
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-5"
        >
          <div className="flex-1 min-w-[180px]">
            <label className="text-xs text-[#D6C7AE]">Dish Name</label>
            <input
              required
              value={dishName}
              onChange={(e) => setDishName(e.target.value)}
              placeholder="e.g. Shahi Paneer"
              className="mt-1 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 text-xs outline-none"
            />
          </div>
          <div className="w-40">
            <label className="text-xs text-[#D6C7AE]">Category</label>
            <input
              required
              value={dishCategory}
              onChange={(e) => setDishCategory(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 text-xs outline-none"
            />
          </div>
          <div className="w-32">
            <label className="text-xs text-[#D6C7AE]">Base Price (Rs)</label>
            <input
              required
              type="number"
              value={dishPrice}
              onChange={(e) => setDishPrice(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 text-xs outline-none"
            />
          </div>
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-xl bg-[#E87A24] px-5 py-2.5 text-xs font-bold text-[#14110E]"
          >
            <Plus className="h-4 w-4" /> Create &amp; Push to All Branches
          </button>
        </form>

        {/* Branch Price & Sold Out Table */}
        <section>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold mb-3">
            <SlidersHorizontal className="h-5 w-5 text-[#D4AF37]" />
            Branch Price &amp; Availability Overrides
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#D4AF37]/15 bg-[#28211A] text-[#D6C7AE]">
                <tr>
                  <th className="p-3.5">Dish</th>
                  <th className="p-3.5">Base Price</th>
                  {branches.map((b) => (
                    <th key={b.id} className="p-3.5">{b.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4AF37]/10">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="p-3.5 font-semibold">{item.name}</td>
                    <td className="p-3.5 text-[#D6C7AE]">Rs {item.price}</td>
                    {branches.map((b) => {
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
                              className="w-20 rounded-lg border border-[#D4AF37]/25 bg-[#14110E] px-2 py-1 text-xs"
                            />
                            <button
                              onClick={() => updateOverride(b.id, item.id, { isAvailable: !effAvail })}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                                effAvail ? 'bg-[#0B3D2E] text-emerald-200' : 'bg-red-500/20 text-red-300'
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
        </section>

        {/* Live Stock per Branch */}
        <section>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold mb-3">
            <Package className="h-5 w-5 text-[#D4AF37]" />
            Live Ingredient Stock (Auto-86 Linked Dishes)
          </h2>
          <div className="grid gap-5 md:grid-cols-2">
            {branches.map((b) => (
              <div key={b.id} className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-5">
                <h3 className="font-display text-lg font-bold text-[#D4AF37]">{b.name}</h3>
                <div className="mt-3 space-y-2.5">
                  {b.stockItems.map((s) => {
                    const isLow = s.quantity < s.minThreshold;
                    return (
                      <div
                        key={s.id}
                        className={`flex items-center justify-between rounded-xl border p-3 text-xs ${
                          isLow ? 'border-red-500/50 bg-red-500/10' : 'border-[#D4AF37]/10 bg-[#14110E]'
                        }`}
                      >
                        <div>
                          <div className="font-bold">{s.name}</div>
                          <div className="text-[11px] text-[#D6C7AE]">
                            Min: {s.minThreshold} {s.unit} {isLow && '• LOW STOCK ALERT'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateStock(s.id, Math.max(0, s.quantity - 1))}
                            className="rounded bg-[#28211A] px-2.5 py-1 font-bold"
                          >
                            -1
                          </button>
                          <span className="w-16 text-center font-bold">
                            {s.quantity} {s.unit}
                          </span>
                          <button
                            onClick={() => updateStock(s.id, s.quantity + 1)}
                            className="rounded bg-[#0B3D2E] px-2.5 py-1 font-bold"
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
        </section>
      </main>
    </div>
  );
}
