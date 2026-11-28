'use client';

import { useEffect, useState, useCallback } from 'react';
import { Navbar } from '@/components/ui/Navbar';
import { useAuthGuard } from '@/components/auth/AuthGuard';
import { ShieldCheck, IndianRupee, Building2, Power } from 'lucide-react';

interface AdminResponse {
  metrics: {
    totalRestaurants: number;
    activeRestaurants: number;
    totalMRR: number;
    trialCount: number;
  };
  restaurants: Array<{
    id: string;
    name: string;
    ownerEmail: string;
    isActive: boolean;
    branches: Array<{ id: string; name: string }>;
    subscriptions: Array<{
      plan: string;
      status: string;
      setupFee: number;
      monthlyFee: number;
    }>;
  }>;
}

export default function SuperAdminPage() {
  const { status } = useAuthGuard(['SUPER_ADMIN']);
  const [data, setData] = useState<AdminResponse | null>(null);

  const reload = useCallback(async () => {
    const res = await fetch('/api/admin/restaurants');
    if (res.ok) {
      const json = await res.json();
      setData(json);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/restaurants')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json) setData(json);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleActive = async (restaurantId: string, isActive: boolean) => {
    await fetch('/api/admin/restaurants', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ restaurantId, isActive: !isActive }),
    });
    reload();
  };

  const changePlan = async (restaurantId: string, plan: string) => {
    await fetch('/api/admin/restaurants', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ restaurantId, plan, status: 'ACTIVE' }),
    });
    reload();
  };

  return (
    <div className="min-h-screen bg-[#070605] text-[#FAF4E8]">
      <Navbar title="Super Admin SaaS" />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-7 w-7 text-[#D9A441]" />
          <div>
            <h1 className="font-display text-2xl font-bold gold-gradient-text">
              RestoNexa Platform Control
            </h1>
            <p className="text-xs text-[#B6A88E]">
              Starter (Rs 15,000 + Rs 1,999/mo) • Growth (Rs 25,000 + Rs 3,499/mo) • Brand (Rs 49,000 + Rs 5,999/mo)
            </p>
          </div>
        </div>

        {!data && (
          <div className="mt-6 rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-8 text-center text-sm text-[#D6C7AE]">
            {status === 'unauthenticated' ? 'Redirecting to login...' : 'Loading Super Admin Console...'}
          </div>
        )}

        {data && (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#D9A441]/20 bg-[#110E0B] p-5">
                <div className="flex items-center justify-between text-xs text-[#B6A88E]">
                  <span>Total MRR</span>
                  <IndianRupee className="h-4 w-4 text-[#D9A441]" />
                </div>
                <div className="font-display mt-2 text-3xl font-bold text-[#F3C669]">
                  Rs {data.metrics.totalMRR.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="rounded-2xl border border-[#D9A441]/20 bg-[#110E0B] p-5">
                <div className="flex items-center justify-between text-xs text-[#B6A88E]">
                  <span>Total Restaurants</span>
                  <Building2 className="h-4 w-4 text-emerald-400" />
                </div>
                <div className="font-display mt-2 text-3xl font-bold">
                  {data.metrics.totalRestaurants}
                </div>
              </div>
              <div className="rounded-2xl border border-[#D9A441]/20 bg-[#110E0B] p-5">
                <div className="text-xs text-[#B6A88E]">Active Clients</div>
                <div className="font-display mt-2 text-3xl font-bold text-emerald-400">
                  {data.metrics.activeRestaurants}
                </div>
              </div>
              <div className="rounded-2xl border border-[#D9A441]/20 bg-[#110E0B] p-5">
                <div className="text-xs text-[#B6A88E]">In Trial</div>
                <div className="font-display mt-2 text-3xl font-bold">{data.metrics.trialCount}</div>
              </div>
            </div>

            <div className="mt-6 overflow-x-auto rounded-2xl border border-[#D9A441]/20 bg-[#110E0B]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#D9A441]/15 bg-[#1A1510] text-[#B6A88E]">
                  <tr>
                    <th className="p-4">Restaurant</th>
                    <th className="p-4">Owner</th>
                    <th className="p-4">Branches</th>
                    <th className="p-4">Plan &amp; Fee</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9A441]/10">
                  {data.restaurants.map((r) => {
                    const sub = r.subscriptions[0];
                    return (
                      <tr key={r.id}>
                        <td className="p-4 font-semibold text-[#FAF4E8]">{r.name}</td>
                        <td className="p-4 text-[#B6A88E]">{r.ownerEmail}</td>
                        <td className="p-4">{r.branches.length}</td>
                        <td className="p-4">
                          <select
                            value={sub?.plan || 'STARTER'}
                            onChange={(e) => changePlan(r.id, e.target.value)}
                            className="rounded-lg border border-[#D9A441]/25 bg-[#070605] px-2 py-1 text-xs"
                          >
                            <option value="STARTER">Starter (Rs 1,999/mo)</option>
                            <option value="GROWTH">Growth (Rs 3,499/mo)</option>
                            <option value="BRAND">Brand (Rs 5,999/mo)</option>
                          </select>
                        </td>
                        <td className="p-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${r.isActive
                              ? 'bg-[#1E4D3B] text-emerald-200'
                              : 'bg-red-500/20 text-red-300'
                              }`}
                          >
                            {r.isActive ? sub?.status || 'ACTIVE' : 'DEACTIVATED'}
                          </span>
                        </td>
                        <td className="p-4">
                          <button
                            onClick={() => toggleActive(r.id, r.isActive)}
                            className="flex items-center gap-1 rounded-lg border border-[#D9A441]/20 bg-[#1A1510] px-3 py-1.5 font-semibold hover:border-[#D9A441]"
                          >
                            <Power className="h-3.5 w-3.5" />
                            {r.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
