'use client';

import { useEffect, useState, useCallback } from 'react';
import { Navbar } from '@/components/ui/Navbar';
import { useAuthGuard } from '@/components/auth/AuthGuard';
import { Settings, QrCode, MapPin, Save, Plus, Users, Download, ExternalLink, RefreshCw, Printer } from 'lucide-react';

interface BranchSettings {
  id: string;
  name: string;
  slug: string;
  gstNumber: string | null;
  upiId: string | null;
  googleReviewUrl: string | null;
  latitude: number;
  longitude: number;
  geoRadiusM: number;
  tables: Array<{
    id: string;
    tableNumber: number;
    qrCode: { id: string; qrDataUrl: string | null; targetUrl: string; scans: number } | null;
  }>;
}

interface StaffRow {
  id: string;
  name: string;
  role: string;
  isOnDuty: boolean;
  branch: { id: string; name: string };
  user: { email: string; isActive: boolean };
}

export default function SettingsPage() {
  useAuthGuard(['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN']);
  const [branches, setBranches] = useState<BranchSettings[]>([]);
  const [staffList, setStaffList] = useState<StaffRow[]>([]);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPass, setStaffPass] = useState('demo1234');
  const [staffRole, setStaffRole] = useState<'WAITER' | 'KITCHEN_STAFF' | 'BRANCH_MANAGER'>('WAITER');
  const [staffBranchId, setStaffBranchId] = useState('');
  const [toast, setToast] = useState('');
  const [restaurantName, setRestaurantName] = useState('Spice Garden');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const reload = useCallback(async () => {
    const [res, sRes, dRes] = await Promise.all([
      fetch('/api/settings'),
      fetch('/api/staff'),
      fetch('/api/owner/dashboard'),
    ]);
    if (res.ok) {
      const d = await res.json();
      setBranches(d.branches || []);
      if (d.branches?.[0]?.id) setStaffBranchId((prev) => prev || d.branches[0].id);
    }
    if (sRes.ok) {
      const s = await sRes.json();
      setStaffList(s.staff || []);
    }
    if (dRes.ok) {
      const d2 = await dRes.json();
      if (d2?.restaurant?.name) setRestaurantName(d2.restaurant.name);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/settings').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/staff').then((r) => (r.ok ? r.json() : null)),
    ]).then(([d, s]) => {
      if (!active) return;
      if (d) {
        setBranches(d.branches || []);
        if (d.branches?.[0]?.id) setStaffBranchId(d.branches[0].id);
      }
      if (s) setStaffList(s.staff || []);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffBranchId) return;
    const res = await fetch('/api/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        branchId: staffBranchId,
        name: staffName,
        email: staffEmail,
        password: staffPass,
        role: staffRole,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast(d.error || 'Failed to add staff');
      return;
    }
    setStaffName('');
    setStaffEmail('');
    showToast('Staff member added!');
    reload();
  };

  const toggleDuty = async (staffId: string, isOnDuty: boolean) => {
    await fetch('/api/staff', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ staffId, isOnDuty: !isOnDuty }),
    });
    reload();
  };

  const saveBranch = async (b: BranchSettings) => {
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        branchId: b.id,
        gstNumber: b.gstNumber,
        upiId: b.upiId,
        googleReviewUrl: b.googleReviewUrl,
        latitude: b.latitude,
        longitude: b.longitude,
        geoRadiusM: b.geoRadiusM,
      }),
    });
    if (res.ok) {
      showToast(`${b.name} settings saved!`);
      reload();
    }
  };

  const addTableQr = async (b: BranchSettings) => {
    const nextNum =
      b.tables.length > 0 ? Math.max(...b.tables.map((t) => t.tableNumber)) + 1 : 1;
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ branchId: b.id, addTableNumber: nextNum }),
    });
    if (res.ok) {
      showToast(`Table #${nextNum} + QR generated for ${b.name}!`);
      reload();
    }
  };

  const refreshQrs = async (b: BranchSettings) => {
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ branchId: b.id, regenerateQrs: true }),
    });
    if (res.ok) {
      showToast(`All Table QRs refreshed for ${b.name}!`);
      reload();
    }
  };

  const printTents = (b: BranchSettings) => {
    import('@/lib/print').then(({ printTableTents }) => {
      printTableTents({
        restaurantName: restaurantName,
        branchName: b.name,
        loyaltyTagline: '★ Earn 5 Stamps = FREE Signature Biryani ★',
        tables: b.tables.map((t) => ({
          tableNumber: t.tableNumber,
          qrDataUrl: t.qrCode?.qrDataUrl || null,
        })),
      });
    });
  };

  return (
    <div className="min-h-screen bg-[#14110E] text-[#FFF9ED]">
      <Navbar title="Restaurant Settings" />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
        <div className="flex items-center gap-3">
          <Settings className="h-7 w-7 text-[#D4AF37]" />
          <div>
            <h1 className="font-display text-3xl font-bold gold-gradient-text">
              GST, UPI ID, 100m Geo-Fence &amp; Table QR Generator
            </h1>
            <p className="text-xs text-[#D6C7AE]">
              Configure branch identity, dine-in GPS coordinates, and generate scannable table QR codes.
            </p>
          </div>
        </div>

        {toast && (
          <div className="rounded-xl bg-[#1E1914] px-4 py-2.5 text-xs font-semibold text-[#FFF9ED]">
            {toast}
          </div>
        )}

        {branches.map((b, idx) => (
          <div key={b.id} className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-[#D4AF37]">{b.name}</h2>
              <button
                onClick={() => saveBranch(b)}
                className="flex items-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#14110E]"
              >
                <Save className="h-4 w-4" /> Save Settings
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6 text-xs">
              <div>
                <label className="text-[#D6C7AE]">GST Number</label>
                <input
                  value={b.gstNumber || ''}
                  onChange={(e) => {
                    const next = [...branches];
                    next[idx].gstNumber = e.target.value;
                    setBranches(next);
                  }}
                  className="mt-1 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 outline-none"
                />
              </div>
              <div>
                <label className="text-[#D6C7AE]">UPI ID</label>
                <input
                  value={b.upiId || ''}
                  onChange={(e) => {
                    const next = [...branches];
                    next[idx].upiId = e.target.value;
                    setBranches(next);
                  }}
                  className="mt-1 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 outline-none"
                />
              </div>
              <div>
                <label className="text-[#D6C7AE]">Google Review URL</label>
                <input
                  placeholder="https://g.page/r/..."
                  value={b.googleReviewUrl || ''}
                  onChange={(e) => {
                    const next = [...branches];
                    next[idx].googleReviewUrl = e.target.value;
                    setBranches(next);
                  }}
                  className="mt-1 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 outline-none"
                />
              </div>
              <div>
                <label className="flex items-center gap-1 text-[#D6C7AE]">
                  <MapPin className="h-3 w-3 text-[#D4AF37]" /> Latitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={b.latitude}
                  onChange={(e) => {
                    const next = [...branches];
                    next[idx].latitude = parseFloat(e.target.value) || 0;
                    setBranches(next);
                  }}
                  className="mt-1 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 outline-none"
                />
              </div>
              <div>
                <label className="text-[#D6C7AE]">Longitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={b.longitude}
                  onChange={(e) => {
                    const next = [...branches];
                    next[idx].longitude = parseFloat(e.target.value) || 0;
                    setBranches(next);
                  }}
                  className="mt-1 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 outline-none"
                />
              </div>
              <div>
                <label className="text-[#D6C7AE]">Geo-Fence Radius (m)</label>
                <input
                  type="number"
                  value={b.geoRadiusM}
                  onChange={(e) => {
                    const next = [...branches];
                    next[idx].geoRadiusM = parseInt(e.target.value, 10) || 100;
                    setBranches(next);
                  }}
                  className="mt-1 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 outline-none"
                />
              </div>
            </div>

            <div className="border-t border-[#D4AF37]/15 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="flex items-center gap-2 text-sm font-bold">
                  <QrCode className="h-4 w-4 text-[#D4AF37]" />
                  Scannable Table QRs ({b.tables.length})
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => printTents(b)}
                    className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/30 bg-[#14110E] px-3 py-1.5 text-xs font-semibold hover:border-[#D4AF37]"
                  >
                    <Printer className="h-3.5 w-3.5 text-[#D4AF37]" /> Print Table Tents
                  </button>
                  <button
                    onClick={() => refreshQrs(b)}
                    className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/30 bg-[#14110E] px-3 py-1.5 text-xs font-semibold hover:border-[#D4AF37]"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#D4AF37]" /> Refresh QRs
                  </button>
                  <button
                    onClick={() => addTableQr(b)}
                    className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/30 bg-[#28211A] px-3 py-1.5 text-xs font-semibold hover:border-[#D4AF37]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Table + QR
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {b.tables.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-col items-center rounded-xl bg-[#FFF9ED] p-3 text-[#14110E]"
                  >
                    {t.qrCode?.qrDataUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={t.qrCode.qrDataUrl} alt={`Table ${t.tableNumber}`} className="h-28 w-28" />
                    )}
                    <div className="mt-1 text-xs font-bold">Table #{t.tableNumber}</div>
                    <div className="text-[10px] text-neutral-600">{t.qrCode?.scans || 0} scans</div>
                    {t.qrCode?.qrDataUrl && (
                      <div className="mt-2 flex items-center gap-1.5">
                        <a
                          href={t.qrCode.qrDataUrl}
                          download={`${b.slug}-table-${t.tableNumber}-qr.png`}
                          className="inline-flex items-center gap-1 rounded-md bg-[#14110E] px-2 py-1 text-[10px] font-semibold text-[#FFF9ED] hover:opacity-90"
                        >
                          <Download className="h-3 w-3 text-[#D4AF37]" /> PNG
                        </a>
                        <a
                          href={t.qrCode.targetUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-[#14110E]/20 px-2 py-1 text-[10px] font-semibold text-[#14110E] hover:bg-[#14110E]/10"
                        >
                          <ExternalLink className="h-3 w-3" /> Open
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
        {/* Staff Management */}
        <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#D4AF37]" />
            <h2 className="font-display text-2xl font-bold">Staff Management</h2>
          </div>

          <form onSubmit={handleAddStaff} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 text-xs">
            <input
              required
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="Staff Name"
              className="rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 outline-none"
            />
            <input
              required
              type="email"
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              placeholder="Email"
              className="rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 outline-none"
            />
            <input
              required
              type="password"
              minLength={8}
              value={staffPass}
              onChange={(e) => setStaffPass(e.target.value)}
              placeholder="Password (min 8)"
              className="rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 outline-none"
            />
            <select
              value={staffRole}
              onChange={(e) => setStaffRole(e.target.value as 'WAITER' | 'KITCHEN_STAFF' | 'BRANCH_MANAGER')}
              className="rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 outline-none"
            >
              <option value="WAITER">Waiter</option>
              <option value="KITCHEN_STAFF">Kitchen Staff</option>
              <option value="BRANCH_MANAGER">Branch Manager</option>
            </select>
            <select
              value={staffBranchId}
              onChange={(e) => setStaffBranchId(e.target.value)}
              className="rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2 outline-none"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-xl bg-[#D4AF37] px-4 py-2 font-bold text-[#14110E]"
            >
              + Add Staff
            </button>
          </form>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {staffList.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-[#D4AF37]/15 bg-[#14110E] p-3.5 text-xs"
              >
                <div>
                  <div className="font-bold text-[#FFF9ED]">{s.name}</div>
                  <div className="text-[11px] text-[#D6C7AE]">
                    {s.role} • {s.branch.name}
                  </div>
                  <div className="text-[10px] text-[#D4AF37]">{s.user.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleDuty(s.id, s.isOnDuty)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${s.isOnDuty ? 'bg-[#1E1914] text-[#FFF9ED]' : 'bg-[#28211A] text-[#D6C7AE]'
                    }`}
                >
                  {s.isOnDuty ? 'On Duty' : 'Off Duty'}
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
