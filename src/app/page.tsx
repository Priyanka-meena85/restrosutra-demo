'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  QrCode,
  ChefHat,
  LayoutDashboard,
  ShieldCheck,
  BellRing,
  Sparkles,
  ArrowRight,
  Store,
  Smartphone,
} from 'lucide-react';
import { Navbar } from '@/components/ui/Navbar';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#120E0C] text-[#FBF5EC]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-20">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="rounded-3xl border border-[#FBF5EC]/10 bg-gradient-to-br from-[#1C1512] via-[#17110E] to-[#1E4D3B]/25 p-8 sm:p-12 shadow-2xl"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E87A24]/30 bg-[#E87A24]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#E87A24]">
            <Sparkles className="h-3.5 w-3.5" />
            Complete Multi-Branch Restaurant OS
          </div>

          <h1 className="font-display mt-6 text-4xl font-bold leading-tight tracking-tight text-[#FBF5EC] sm:text-6xl">
            Ek QR Se Pura Restaurant Chalega,
            <span className="block text-[#E87A24]">Ek Login Se Saari Branches.</span>
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#B8A99A] sm:text-lg">
            Production-ready QR ordering with 100m GPS verification, live Kitchen Display System (KDS),
            table-side split UPI/Razorpay billing, multi-branch price &amp; stock overrides, and
            n8n + WhatsApp Cloud API automation.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/menu/purani-branch/1"
              className="inline-flex items-center gap-2 rounded-xl bg-[#E87A24] px-6 py-3.5 text-sm font-bold text-[#120E0C] shadow-lg shadow-[#E87A24]/25 transition hover:bg-[#F28C38]"
            >
              <Smartphone className="h-4 w-4" />
              Open Table 1 QR Menu (Purani)
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/menu/mall-branch/1"
              className="inline-flex items-center gap-2 rounded-xl border border-[#FBF5EC]/15 bg-[#271E19] px-6 py-3.5 text-sm font-semibold text-[#FBF5EC] transition hover:border-[#E87A24]/50"
            >
              <Store className="h-4 w-4 text-[#E87A24]" />
              Open Table 1 QR Menu (Mall)
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-[#1E4D3B] bg-[#1E4D3B]/40 px-6 py-3.5 text-sm font-semibold text-[#FBF5EC] transition hover:bg-[#1E4D3B]/60"
            >
              Staff / Owner Login
            </Link>
          </div>
        </motion.div>

        {/* Live Module Portals */}
        <section className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: 'Customer QR Menu',
              desc: 'Veg/Non-veg filter, dish customizations, 100m GPS check, split UPI pay & Waiter Bulayein.',
              href: '/menu/purani-branch/1',
              icon: QrCode,
              accent: 'bg-[#E87A24]/15 text-[#E87A24]',
            },
            {
              title: 'Kitchen Display (KDS)',
              desc: 'Live SSE order cards, 15-min RED LATE alert, sound chime & bill-lock verification.',
              href: '/kds',
              icon: ChefHat,
              accent: 'bg-[#1E4D3B]/40 text-emerald-400',
            },
            {
              title: 'Owner Multi-Branch',
              desc: 'Purani + Mall Night Closing Z-report, leakage control, live stock & WhatsApp automation.',
              href: '/owner',
              icon: LayoutDashboard,
              accent: 'bg-[#E87A24]/15 text-[#E87A24]',
            },
            {
              title: 'Super Admin SaaS',
              desc: 'Manage client restaurants, Starter/Growth/Brand plans, MRR & trial activation.',
              href: '/admin',
              icon: ShieldCheck,
              accent: 'bg-[#1E4D3B]/40 text-emerald-400',
            },
          ].map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="group rounded-2xl border border-[#FBF5EC]/10 bg-[#1C1512] p-6 transition hover:border-[#E87A24]/50 hover:bg-[#271E19]"
            >
              <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${card.accent}`}>
                <card.icon className="h-5 w-5" />
              </div>
              <h2 className="font-display mt-4 text-xl font-semibold text-[#FBF5EC] group-hover:text-[#E87A24]">
                {card.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#B8A99A]">{card.desc}</p>
            </Link>
          ))}
        </section>

        {/* Waiter Quick Link */}
        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#FBF5EC]/10 bg-[#1C1512] p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E87A24]/15 text-[#E87A24]">
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-[#FBF5EC]">Waiter Station (Waiter Ali &amp; Team)</h3>
              <p className="text-xs text-[#B8A99A]">
                Instant &ldquo;Waiter Bulayein&rdquo; table alerts, assigned tables &amp; table-side split billing.
              </p>
            </div>
          </div>
          <Link
            href="/waiter"
            className="rounded-xl bg-[#271E19] px-4 py-2.5 text-xs font-semibold text-[#FBF5EC] border border-[#FBF5EC]/15 hover:border-[#E87A24]"
          >
            Open Waiter View →
          </Link>
        </div>
      </main>
    </div>
  );
}
