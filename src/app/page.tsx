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
  Check,
  MessageSquare,
  MapPin,
} from 'lucide-react';
import { Navbar } from '@/components/ui/Navbar';
import { Floating3DQR, GoldDustParticles, TiltMenuCard } from '@/components/ui/LuxuryEffects';

const PLANS = [
  {
    name: 'Starter',
    setup: 'Rs 15,000',
    monthly: 'Rs 1,999/mo',
    desc: 'Single branch QR ordering, KDS & UPI billing.',
    features: ['1 Branch & 15 Table QRs', 'Live Kitchen Display (KDS)', '100m GPS Dine-in Security', '0% Commission Ordering'],
  },
  {
    name: 'Growth',
    setup: 'Rs 25,000',
    monthly: 'Rs 3,499/mo',
    desc: 'Multi-branch + WhatsApp + Google Sheets automation.',
    popular: true,
    features: ['Up to 3 Branches', 'n8n + Google Sheets Sync', 'WhatsApp SAVE20 & Winback', 'Stock Auto-86 & Leakage Control'],
  },
  {
    name: 'Brand',
    setup: 'Rs 49,000',
    monthly: 'Rs 5,999/mo',
    desc: 'Enterprise restaurant chains with custom SLA.',
    features: ['Unlimited Branches', 'Branch Price & Menu Overrides', 'Combined Night Z-Reports', 'Dedicated WhatsApp Cloud Bot'],
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#FFF8E7]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-16">
        {/* Hero Section with Gold Dust & 3D Floating QR */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-3xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#12110E] via-[#0A0A0A] to-[#0B3D2E]/30 p-8 sm:p-12 shadow-[0_25px_70px_rgba(0,0,0,0.7)]"
        >
          <GoldDustParticles />

          <div className="relative z-10 grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                <Sparkles className="h-3.5 w-3.5" />
                RestroSutra — 0% Commission Restaurant OS
              </div>

              <h1 className="font-display mt-6 text-4xl font-bold leading-tight tracking-tight text-[#FFF8E7] sm:text-6xl">
                Ek QR Se Pura Restaurant Chalega,
                <span className="block gold-gradient-text">Ek Login Se Saari Branches.</span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#B8AD96] sm:text-lg">
                5-star dining experience meets enterprise POS. 100m GPS-verified QR ordering,
                real-time Kitchen Display (KDS), split UPI/Razorpay billing, multi-branch price
                overrides, and WhatsApp + n8n automation.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/menu/spice-garden"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#E87A24] px-6 py-3.5 text-sm font-bold text-[#0A0A0A] shadow-lg shadow-[#E87A24]/25 transition hover:brightness-110"
                >
                  <Smartphone className="h-4 w-4" />
                  Live Customer QR Menu
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#12110E] px-6 py-3.5 text-sm font-semibold text-[#FFF8E7] transition hover:border-[#D4AF37]"
                >
                  <LayoutDashboard className="h-4 w-4 text-[#D4AF37]" />
                  Owner Dashboard
                </Link>
                <Link
                  href="/kitchen"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#0B3D2E] bg-[#0B3D2E]/50 px-6 py-3.5 text-sm font-semibold text-[#FFF8E7] transition hover:bg-[#0B3D2E]/80"
                >
                  <ChefHat className="h-4 w-4 text-emerald-400" />
                  Kitchen KDS
                </Link>
              </div>
            </div>

            <div className="flex flex-col items-center gap-4">
              <Floating3DQR label="Scan • Spice Garden T1" />
              <div className="flex items-center gap-2 text-xs text-[#B8AD96]">
                <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" />
                100m Geo-Fenced • Instant Kitchen Sync
              </div>
            </div>
          </div>
        </motion.section>

        {/* Feature Grid */}
        <section className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: 'QR Ordering & 100m GPS Lock',
              desc: 'Customers scan table QR, customize dishes, call Waiter Bulayein, and split UPI bills with zero app download.',
              href: '/menu/spice-garden',
              icon: QrCode,
            },
            {
              title: 'Real-Time Kitchen (KDS)',
              desc: 'Orders flip in with audio chime. 15-min LATE orders glow red & shake. Bill-lock prevents leakage.',
              href: '/kitchen',
              icon: ChefHat,
            },
            {
              title: 'Multi-Branch Command',
              desc: 'Manage Purani & Mall branches from 1 login. Override prices, mark Sold Out per branch, view Night Z-Reports.',
              href: '/branches',
              icon: Store,
            },
            {
              title: 'Waiter & Split Billing',
              desc: 'Live Waiter Bulayein alerts, Cash/UPI/Card split payments, and Razorpay Test/Live toggle.',
              href: '/billing',
              icon: BellRing,
            },
            {
              title: 'WhatsApp & n8n Automation',
              desc: 'Auto-save to Google Sheets, 3-day SAVE20 offers, 15-day winback, Birthday Free Dessert & WhatsApp orders.',
              href: '/customers',
              icon: MessageSquare,
            },
            {
              title: 'Super Admin SaaS',
              desc: 'Onboard client restaurants, manage Starter/Growth/Brand plans, and track total MRR.',
              href: '/admin',
              icon: ShieldCheck,
            },
          ].map((feat) => (
            <TiltMenuCard
              key={feat.title}
              className="rounded-2xl border border-[#D4AF37]/20 bg-[#12110E] p-6 hover:border-[#D4AF37]/60"
            >
              <Link href={feat.href} className="block">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#D4AF37]">
                  <feat.icon className="h-5 w-5" />
                </div>
                <h2 className="font-display mt-4 text-xl font-semibold text-[#FFF8E7]">
                  {feat.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#B8AD96]">{feat.desc}</p>
              </Link>
            </TiltMenuCard>
          ))}
        </section>

        {/* Pricing Section */}
        <section className="mt-16">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
              Transparent SaaS Pricing
            </span>
            <h2 className="font-display mt-2 text-3xl font-bold sm:text-4xl">
              Save 25–30% Aggregator Commissions
            </h2>
            <p className="mt-2 text-sm text-[#B8AD96]">
              Own ordering link with 0% commission — built for Indian restaurants &amp; multi-branch brands.
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {PLANS.map((plan) => (
              <TiltMenuCard
                key={plan.name}
                className={`rounded-3xl border p-7 ${
                  plan.popular
                    ? 'border-[#D4AF37] bg-gradient-to-b from-[#1A1712] to-[#12110E] shadow-[0_0_40px_rgba(212,175,55,0.12)]'
                    : 'border-[#D4AF37]/20 bg-[#12110E]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl font-bold">{plan.name}</h3>
                  {plan.popular && (
                    <span className="rounded-full bg-[#D4AF37] px-3 py-0.5 text-[11px] font-bold text-[#0A0A0A]">
                      MOST POPULAR
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs text-[#B8AD96]">{plan.desc}</p>
                <div className="mt-5">
                  <div className="font-display text-3xl font-bold text-[#D4AF37]">{plan.monthly}</div>
                  <div className="text-xs text-[#B8AD96]">+ {plan.setup} one-time setup</div>
                </div>
                <ul className="mt-5 space-y-2.5 text-xs text-[#FFF8E7]/90">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-400" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/login"
                  className={`mt-6 block w-full rounded-xl py-3 text-center text-xs font-bold transition ${
                    plan.popular
                      ? 'bg-[#E87A24] text-[#0A0A0A] hover:brightness-110'
                      : 'border border-[#D4AF37]/30 bg-[#1A1712] text-[#FFF8E7] hover:border-[#D4AF37]'
                  }`}
                >
                  Launch Demo →
                </Link>
              </TiltMenuCard>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
