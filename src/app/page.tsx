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
    <div className="min-h-screen bg-[#070605] text-[#FAF4E8]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative overflow-hidden rounded-3xl border border-[#D9A441]/25 bg-gradient-to-br from-[#110E0B] via-[#0B0907] to-[#1A1510] p-8 sm:p-12 shadow-2xl shadow-[#D9A441]/5"
        >
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_240px]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D9A441]/35 bg-[#D9A441]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#F3C669]">
                <Sparkles className="h-3.5 w-3.5" />
                RestroSutra — Complete Restaurant OS
              </div>

              <h1 className="font-display mt-6 text-4xl font-bold leading-tight tracking-tight text-[#FAF4E8] sm:text-6xl">
                Ek QR Se Pura Restaurant Chalega,
                <span className="block gold-gradient-text">Ek Login Se Saari Branches.</span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#B6A88E] sm:text-lg">
                Production-ready QR ordering with 100m GPS verification, live Kitchen Display System (KDS),
                table-side split UPI/Razorpay billing, multi-branch price &amp; stock overrides, and
                n8n + WhatsApp Cloud API automation.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/menu/purani-branch/1"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F3C669] to-[#D9A441] px-6 py-3.5 text-sm font-bold text-[#070605] shadow-lg shadow-[#D9A441]/20 transition hover:opacity-95"
                >
                  <Smartphone className="h-4 w-4" />
                  Open Table 1 QR Menu (Purani)
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/menu/mall-branch/1"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#D9A441]/25 bg-[#1A1510] px-6 py-3.5 text-sm font-semibold text-[#FAF4E8] transition hover:border-[#D9A441]/60"
                >
                  <Store className="h-4 w-4 text-[#D9A441]" />
                  Open Table 1 QR Menu (Mall)
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#1E4D3B] bg-[#1E4D3B]/40 px-6 py-3.5 text-sm font-semibold text-[#FAF4E8] transition hover:bg-[#1E4D3B]/60"
                >
                  Staff / Owner Login
                </Link>
              </div>
            </div>

            <div className="mx-auto flex h-48 w-48 items-center justify-center overflow-hidden rounded-3xl border border-[#D9A441]/35 bg-black p-2 shadow-2xl shadow-[#D9A441]/15 sm:h-56 sm:w-56">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.jpg" alt="RestroSutra Crest" className="h-full w-full object-contain" />
            </div>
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
              accent: 'bg-[#D9A441]/15 text-[#F3C669]',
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
              accent: 'bg-[#D9A441]/15 text-[#F3C669]',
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
              className="group rounded-2xl border border-[#D9A441]/15 bg-[#110E0B] p-6 transition hover:border-[#D9A441]/55 hover:bg-[#1A1510]"
            >
              <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${card.accent}`}>
                <card.icon className="h-5 w-5" />
              </div>
              <h2 className="font-display mt-4 text-xl font-semibold text-[#FAF4E8] group-hover:text-[#F3C669]">
                {card.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#B6A88E]">{card.desc}</p>
            </Link>
          ))}
        </section>

        {/* Waiter Quick Link */}
        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#D9A441]/15 bg-[#110E0B] p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D9A441]/15 text-[#F3C669]">
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-[#FAF4E8]">Waiter Station (Waiter Ali &amp; Team)</h3>
              <p className="text-xs text-[#B6A88E]">
                Instant &ldquo;Waiter Bulayein&rdquo; table alerts, assigned tables &amp; table-side split billing.
              </p>
            </div>
          </div>
          <Link
            href="/waiter"
            className="rounded-xl border border-[#D9A441]/25 bg-[#1A1510] px-4 py-2.5 text-xs font-semibold text-[#FAF4E8] hover:border-[#D9A441]"
          >
            Open Waiter View →
          </Link>
        </div>
      </main>
    </div>
  );
}
