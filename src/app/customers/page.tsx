'use client';

import { useEffect, useState, useCallback } from 'react';
import { Navbar } from '@/components/ui/Navbar';
import { useAuthGuard } from '@/components/auth/AuthGuard';
import { MessageSquare, Send, Users, Sheet } from 'lucide-react';

interface CustomerItem {
  id: string;
  name: string | null;
  phone: string;
  totalVisits: number;
  totalSpent: number;
  favoriteDish: string | null;
  lastVisitAt: string;
}

interface Campaign {
  id: string;
  name: string;
  type: string;
  message: string;
  promoCode: string | null;
  sentCount: number;
}

export default function CustomersPage() {
  useAuthGuard(['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN']);
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [waText, setWaText] = useState('2 Chicken Biryani, 1 Boondi Raita, Delivery');
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const reload = useCallback(async () => {
    const res = await fetch('/api/automation/campaigns');
    if (res.ok) {
      const d = await res.json();
      setCustomers(d.customers || []);
      setCampaigns(d.campaigns || []);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/automation/campaigns')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setCustomers(d.customers || []);
        setCampaigns(d.campaigns || []);
      });
    return () => {
      active = false;
    };
  }, []);

  const runCampaign = async (campaignId: string) => {
    const res = await fetch('/api/automation/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ campaignId }),
    });
    const d = await res.json();
    showToast(`WhatsApp campaign sent to ${d.dispatched ?? 0} customers!`);
    reload();
  };

  const simulateWhatsAppOrder = async () => {
    const res = await fetch('/api/webhooks/whatsapp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        branchSlug: 'purani-branch',
        phone: '+919845012345',
        customerName: 'WhatsApp Guest',
        message: waText,
        address: 'Flat 12, MG Road',
      }),
    });
    const d = await res.json();
    if (res.ok) showToast(`WhatsApp Order #${d.order?.orderNumber} sent straight to Kitchen!`);
    else showToast(d.error || 'Could not parse order');
  };

  return (
    <div className="min-h-screen bg-[#14110E] text-[#FFF9ED]">
      <Navbar title="CRM & WhatsApp" />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold gold-gradient-text">
              Customers, Google Sheets Sync &amp; WhatsApp Automation
            </h1>
            <p className="text-xs text-[#D6C7AE]">
              Auto-synced via n8n webhook • 3-Day SAVE20 • 15-Day Winback • Birthday Free Dessert
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-emerald-500/40 bg-[#0B3D2E]/50 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
            <Sheet className="h-3.5 w-3.5" />
            n8n → Google Sheets Active
          </div>
        </div>

        {toast && (
          <div className="rounded-xl bg-[#0B3D2E] px-4 py-2.5 text-xs font-semibold text-emerald-200">
            {toast}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* WhatsApp Campaigns */}
          <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-5">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold">
              <MessageSquare className="h-5 w-5 text-[#D4AF37]" />
              Automated WhatsApp Campaigns
            </h2>
            <div className="mt-4 space-y-3">
              {campaigns.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-[#D4AF37]/15 bg-[#14110E] p-4 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#D4AF37]">{c.name}</span>
                    <span className="text-[#D6C7AE]">Sent: {c.sentCount}</span>
                  </div>
                  <p className="mt-1.5 text-[#FFF9ED]/90">&ldquo;{c.message}&rdquo;</p>
                  <button
                    onClick={() => runCampaign(c.id)}
                    className="mt-3 rounded-lg bg-[#0B3D2E] px-3.5 py-1.5 text-[11px] font-bold text-emerald-200"
                  >
                    Trigger Campaign Now
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* WhatsApp Order Simulator */}
          <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-5">
            <h2 className="font-display text-xl font-bold">WhatsApp Order-to-Kitchen Bot</h2>
            <p className="mt-1 text-xs text-[#D6C7AE]">
              Incoming WhatsApp text orders automatically parse items and appear in the same Kitchen Display queue as dine-in.
            </p>
            <textarea
              rows={3}
              value={waText}
              onChange={(e) => setWaText(e.target.value)}
              className="mt-3 w-full rounded-xl border border-[#D4AF37]/25 bg-[#14110E] p-3 text-sm outline-none"
            />
            <button
              onClick={simulateWhatsAppOrder}
              className="mt-3 flex items-center gap-2 rounded-xl bg-[#E87A24] px-5 py-2.5 text-xs font-bold text-[#14110E]"
            >
              <Send className="h-4 w-4" /> Send WhatsApp Order to Kitchen
            </button>
          </div>
        </div>

        {/* Customer CRM Table */}
        <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] overflow-hidden">
          <div className="flex items-center gap-2 border-b border-[#D4AF37]/15 px-5 py-4">
            <Users className="h-4 w-4 text-[#D4AF37]" />
            <h2 className="font-display text-lg font-bold">Customer Directory ({customers.length})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#28211A] text-[#D6C7AE]">
                <tr>
                  <th className="p-3.5">Name</th>
                  <th className="p-3.5">Phone</th>
                  <th className="p-3.5">Visits</th>
                  <th className="p-3.5">Total Spent</th>
                  <th className="p-3.5">Favorite Dish</th>
                  <th className="p-3.5">Last Visit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4AF37]/10">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3.5 font-semibold">{c.name || 'Guest'}</td>
                    <td className="p-3.5 text-[#D6C7AE]">{c.phone}</td>
                    <td className="p-3.5">{c.totalVisits}</td>
                    <td className="p-3.5 font-bold text-[#D4AF37]">Rs {c.totalSpent}</td>
                    <td className="p-3.5">{c.favoriteDish || '—'}</td>
                    <td className="p-3.5 text-[#D6C7AE]">
                      {new Date(c.lastVisitAt).toLocaleDateString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
