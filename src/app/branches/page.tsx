'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Navbar } from '@/components/ui/Navbar';
import { useAuthGuard } from '@/components/auth/AuthGuard';
import { Store, Plus, MoonStar, TrendingUp } from 'lucide-react';

interface BranchReport {
  branchId: string;
  branchName: string;
  gstNumber: string | null;
  upiId: string | null;
  cashDrawer: number;
  totalSale: number;
  cashSale: number;
  upiSale: number;
  cardSale: number;
}

export default function BranchesPage() {
  useAuthGuard(['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN']);
  const [reports, setReports] = useState<BranchReport[]>([]);
  const [combinedTotal, setCombinedTotal] = useState(0);
  const [activeBranchId, setActiveBranchId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newAddr, setNewAddr] = useState('');
  const [toast, setToast] = useState('');

  const reload = useCallback(async () => {
    const res = await fetch('/api/owner/dashboard');
    if (res.ok) {
      const d = await res.json();
      setReports(d.nightClosing?.branchZReports || []);
      setCombinedTotal(d.nightClosing?.combinedTotal || 0);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/owner/dashboard')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setReports(d.nightClosing?.branchZReports || []);
        setCombinedTotal(d.nightClosing?.combinedTotal || 0);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/branches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newName,
        address: newAddr,
        cloneFromBranchId: reports[0]?.branchId,
      }),
    });
    if (res.ok) {
      setNewName('');
      setNewAddr('');
      setToast('New branch added & menu cloned in 1 click!');
      reload();
      setTimeout(() => setToast(''), 4000);
    }
  };

  const leader = [...reports].sort((a, b) => b.totalSale - a.totalSale)[0];

  return (
    <div className="min-h-screen bg-[#14110E] text-[#FFF9ED]">
      <Navbar title="Multi-Branch Command" />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold gold-gradient-text">
              Purani &amp; Mall Branches — Night Closing View
            </h1>
            <p className="text-xs text-[#D6C7AE]">
              Click any branch card to zoom &amp; inspect separate GST, UPI ID, Cash Drawer &amp; Z-Report
            </p>
          </div>
          {leader && (
            <div className="flex items-center gap-2 rounded-full border border-emerald-500/40 bg-[#0B3D2E]/60 px-4 py-1.5 text-xs font-bold text-emerald-300">
              <TrendingUp className="h-4 w-4" />
              Leading Branch: {leader.branchName} (Rs {leader.totalSale.toLocaleString('en-IN')})
            </div>
          )}
        </div>

        {/* Night Closing Combined Banner */}
        <div className="mt-6 rounded-3xl border border-[#D4AF37]/40 bg-gradient-to-r from-[#1E1914] via-[#28211A] to-[#0B3D2E]/30 p-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
            <MoonStar className="h-4 w-4" />
            Combined Night View Total
          </div>
          <div className="font-display mt-2 text-4xl font-bold gold-gradient-text">
            Rs {combinedTotal.toLocaleString('en-IN')}
          </div>
          <p className="mt-1 text-xs text-[#D6C7AE]">
            {reports.map((r) => `${r.branchName} Rs ${r.totalSale.toLocaleString('en-IN')}`).join(' + ')}
          </p>
        </div>

        {toast && (
          <div className="mt-4 rounded-xl bg-[#0B3D2E] px-4 py-2.5 text-xs font-semibold text-emerald-200">
            {toast}
          </div>
        )}

        {/* Interactive Branch Cards */}
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {reports.map((b) => {
            const isSelected = activeBranchId === b.branchId;
            return (
              <motion.div
                key={b.branchId}
                layout
                whileHover={{ y: -4 }}
                animate={{ scale: isSelected ? 1.02 : 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                onClick={() => setActiveBranchId(isSelected ? null : b.branchId)}
                className={`cursor-pointer rounded-2xl border p-6 transition ${
                  isSelected
                    ? 'border-[#D4AF37] bg-[#28211A] shadow-[0_0_30px_rgba(212,175,55,0.2)]'
                    : 'border-[#D4AF37]/20 bg-[#1E1914] hover:border-[#D4AF37]/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Store className="h-5 w-5 text-[#D4AF37]" />
                    <h2 className="font-display text-2xl font-bold">{b.branchName}</h2>
                  </div>
                  <span className="rounded-full bg-[#D4AF37]/15 px-3 py-1 text-xs font-bold text-[#D4AF37]">
                    Rs {b.totalSale.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-[#D6C7AE]">
                  <div>GSTIN: {b.gstNumber || 'Pending'}</div>
                  <div>UPI ID: {b.upiId || 'Pending'}</div>
                  <div>Cash Drawer: Rs {b.cashDrawer.toLocaleString('en-IN')}</div>
                  <div>UPI Today: Rs {b.upiSale.toLocaleString('en-IN')}</div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* 1-Click Add 3rd Branch */}
        <form
          onSubmit={handleAddBranch}
          className="mt-8 flex flex-wrap items-end gap-3 rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-5"
        >
          <div className="flex-1 min-w-[180px]">
            <label className="text-xs text-[#D6C7AE]">Add 3rd Branch Name</label>
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Indiranagar Branch"
              className="mt-1 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2.5 text-xs outline-none"
            />
          </div>
          <div className="flex-1 min-w-[220px]">
            <label className="text-xs text-[#D6C7AE]">Address</label>
            <input
              required
              value={newAddr}
              onChange={(e) => setNewAddr(e.target.value)}
              placeholder="100ft Road, Indiranagar"
              className="mt-1 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] px-3 py-2.5 text-xs outline-none"
            />
          </div>
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-xl bg-[#E87A24] px-5 py-2.5 text-xs font-bold text-[#14110E]"
          >
            <Plus className="h-4 w-4" /> Add Branch &amp; Clone Menu
          </button>
        </form>
      </main>
    </div>
  );
}
