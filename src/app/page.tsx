'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  AlertTriangle,
  Clock,
  Package,
  BellRing,
  MapPin,
  TrendingUp,
  Award,
  MessageSquare,
  Store,
  Check,
  ChevronDown,
  Star,
  Phone,
  Mail,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import {
  AnimatedCounter,
  Floating3DQR,
  GoldDustParticles,
  TiltMenuCard,
} from '@/components/ui/LuxuryEffects';

const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    title: 'Scan QR',
    subtitle: 'Customer scans Table #3 QR — no app download needed.',
    screenTitle: 'Spice Garden • Table #3',
    screenBody: 'QR Verified • 100m Location Check Passed',
    badge: 'Step 1/5',
  },
  {
    step: 2,
    title: 'Menu + Customize',
    subtitle: 'Onion, Tomato, Cheese, Capsicum, Extra Sauce with live price.',
    screenTitle: 'Paneer Tikka (Rs 260)',
    screenBody: '+ Extra Cheese (Rs 50) • + Extra Sauce (Rs 30) • No Onion',
    badge: 'Step 2/5',
  },
  {
    step: 3,
    title: 'Order #1042 Placed',
    subtitle: 'Instant subtotal Rs 840 & direct kitchen routing.',
    screenTitle: 'Order #1042 Confirmed',
    screenBody: '2x Paneer Tikka, 1x Veg Pizza • Subtotal Rs 840',
    badge: 'Step 3/5',
  },
  {
    step: 4,
    title: 'Kitchen Screen + Timer',
    subtitle: 'Live KDS card with running prep timer & audio chime.',
    screenTitle: 'Kitchen Display (KDS)',
    screenBody: 'Status: PREPARING • Elapsed: 04:12 • Table #3',
    badge: 'Step 4/5',
  },
  {
    step: 5,
    title: 'Ready & Served',
    subtitle: 'Customer sees live status & pays via UPI Split Bill.',
    screenTitle: 'Order #1042 READY',
    screenBody: 'Waiter Ali notified • Split UPI QR ready',
    badge: 'Step 5/5',
  },
];

const FAQS = [
  {
    q: 'Kya customer bahar se fake order kar sakta hai?',
    a: 'Nahi, Location Verification hai, 100m ke bahar se Order Blocked.',
  },
  {
    q: 'Kya customer table change karne par order kharab hoga?',
    a: 'Nahi, order table se link hota hai, waiter 1 click me table transfer kar sakta hai.',
  },
  {
    q: 'Kya Zomato/Swiggy se alag hai?',
    a: 'Haan, yaha 0% commission, paisa direct aapke UPI me.',
  },
  {
    q: 'Setup me kitna time lagega?',
    a: '2 din me pura setup + staff training free.',
  },
  {
    q: 'Kya mere paas 1 hi branch hai to bhi kaam karega?',
    a: 'Haan, Starter plan 1 branch ke liye hi hai, baad me branch badha sakte ho.',
  },
];

export default function HomePage() {
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);
  const currentStep = HOW_IT_WORKS_STEPS[activeStep];

  // Phase 4: Zero popups for first 30 seconds; show only at 30s or desktop exit-intent
  useEffect(() => {
    let dismissed = false;
    const timer = setTimeout(() => {
      if (!dismissed) setShowEnquiryModal(true);
    }, 30000);

    const onMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 0 && !dismissed) {
        dismissed = true;
        setShowEnquiryModal(true);
      }
    };
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#0A0A0A] pb-24 md:pb-0 text-[#FFF8E7] scroll-smooth">
      {/* SECTION 1: STICKY HEADER */}
      <header className="sticky top-0 z-50 border-b border-[#D4AF37]/20 bg-[#0A0A0A]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="h-9 w-9 overflow-hidden rounded-lg border border-[#D4AF37]/50 bg-black shadow-[0_0_16px_rgba(212,175,55,0.4)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.webp" alt="Restro Sutra" width={36} height={36} fetchPriority="high" className="h-full w-full object-cover" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight gold-gradient-text">
              Restro Sutra
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-xs font-semibold text-[#B8AD96] md:flex">
            <a href="#features" className="hover:text-[#D4AF37] transition">Features</a>
            <a href="#demo" className="hover:text-[#D4AF37] transition">Demo</a>
            <a href="#pricing" className="hover:text-[#D4AF37] transition">Pricing</a>
            <a href="#faq" className="hover:text-[#D4AF37] transition">FAQ</a>
          </nav>

          <a
            href="#final-cta"
            className="rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#C9A227] px-4 py-2 text-xs font-bold text-[#0A0A0A] shadow-[0_0_20px_rgba(212,175,55,0.3)] transition hover:brightness-110"
          >
            Free Demo Book Karo
          </a>
        </div>
      </header>

      <main>
        {/* SECTION 1: HERO */}
        <section className="relative overflow-hidden border-b border-[#D4AF37]/15 pt-10 pb-8 sm:pt-16">
          <GoldDustParticles />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-[#D4AF37]">
                  <Sparkles className="h-3.5 w-3.5" />
                  SPICE GARDEN ME LIVE CHAL RAHA HAI
                </div>

                <h1 className="font-display mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-[#FFF8E7] sm:text-6xl">
                  Ek QR Se Pura Restaurant Chalega.
                </h1>

                <p className="mt-4 max-w-xl text-base leading-relaxed text-[#B8AD96] sm:text-lg">
                  Paper chit band. Leakage band. Zomato ko 25% commission band.
                </p>

                <div className="mt-7">
                  <Link
                    href="/menu/spice-garden"
                    className="inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#C9A227] px-7 py-3.5 text-sm font-bold text-[#0A0A0A] shadow-[0_10px_30px_rgba(212,175,55,0.3)] transition hover:brightness-110"
                  >
                    Live Demo Dekho
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                <p className="mt-5 text-xs font-semibold tracking-wide text-[#D4AF37]">
                  ★★★★★ 4.9 | 50+ Restaurants | 0% Commission
                </p>
              </motion.div>

              {/* Right: 3D Floating QR + Live Phone Menu Mockup */}
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55 }}
                className="flex flex-col items-center justify-center gap-5 sm:flex-row"
              >
                <Floating3DQR label="Scan Table #1 QR" />

                <div className="w-full max-w-[270px] rounded-[2rem] border-2 border-[#D4AF37]/40 bg-[#12110E] p-4 shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
                  <div className="flex items-center justify-between border-b border-[#D4AF37]/15 pb-2.5">
                    <div>
                      <div className="font-display text-sm font-bold text-[#FFF8E7]">Spice Garden</div>
                      <div className="text-[10px] text-[#D4AF37]">Table #1 • Live Menu</div>
                    </div>
                    <span className="rounded-full bg-[#0B3D2E] px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      LIVE
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {[
                      { name: 'Paneer Tikka', price: 260, veg: true },
                      { name: 'Veg Pizza', price: 320, veg: true },
                      { name: 'Chicken Biryani', price: 650, veg: false },
                    ].map((dish) => (
                      <div
                        key={dish.name}
                        className="flex items-center justify-between rounded-xl border border-[#D4AF37]/15 bg-[#0A0A0A] p-2.5"
                      >
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-semibold">
                            <span
                              className={`h-2 w-2 rounded-full ${dish.veg ? 'bg-emerald-400' : 'bg-red-500'
                                }`}
                            />
                            {dish.name}
                          </div>
                          <div className="text-[11px] font-bold text-[#D4AF37]">Rs {dish.price}</div>
                        </div>
                        <Link
                          href="/menu/spice-garden"
                          className="rounded-lg bg-[#E87A24] px-2.5 py-1 text-[10px] font-bold text-[#0A0A0A]"
                        >
                          + Add
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Bottom Marquee (lightweight CSS) */}
            <div className="mt-12 overflow-hidden border-t border-[#D4AF37]/15 pt-4">
              <div className="animate-marquee flex w-max whitespace-nowrap text-xs font-semibold tracking-widest text-[#D4AF37]/90 uppercase">
                <span className="mr-10">
                  Dine-in • Takeaway • Delivery • WhatsApp Ordering • Kitchen Dashboard • Multi-Branch
                </span>
                <span className="mr-10">
                  Dine-in • Takeaway • Delivery • WhatsApp Ordering • Kitchen Dashboard • Multi-Branch
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: PROBLEM */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold sm:text-4xl">
              Kya Ye Aapke Saath Bhi Hota Hai?
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { tag: 'Table 3', text: '2 Biryani order hui, kitchen me 1 pahuchi' },
              { tag: 'Table 7', text: 'Bill ke liye 20 minute wait' },
              { tag: 'Owner', text: 'Raat ko pata hi nahi aaj Rs 1,165 kaha leak hua' },
            ].map((card) => (
              <div
                key={card.tag}
                className="rounded-2xl border border-red-500/40 bg-[#12110E] p-6 shadow-[0_0_28px_rgba(239,68,68,0.16)]"
              >
                <div className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-3 py-1 text-xs font-bold text-red-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {card.tag}
                </div>
                <p className="font-display mt-4 text-xl font-semibold text-[#FFF8E7]">
                  &ldquo;{card.text}&rdquo;
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <p className="font-display text-2xl font-bold gold-gradient-text sm:text-3xl">
              Masla aapki team nahi, masla aapka system hai.
            </p>
            <Link
              href="/menu/spice-garden"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#E87A24] px-6 py-3 text-xs font-bold text-[#0A0A0A]"
            >
              System Live Dekho <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* SECTION 3: HOW IT WORKS */}
        <section id="demo" className="border-y border-[#D4AF37]/15 bg-[#12110E]/50 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className="font-display text-center text-3xl font-bold sm:text-4xl">
              Sirf 5 Steps Me Pura Restaurant
            </h2>

            <div className="mt-10 grid items-center gap-10 lg:grid-cols-2">
              {/* Left: Interactive Phone Mockup */}
              <div className="flex flex-col items-center">
                <div className="w-full max-w-sm rounded-[2rem] border-2 border-[#D4AF37]/45 bg-[#0A0A0A] p-6 shadow-2xl">
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-full bg-[#D4AF37] px-3 py-0.5 font-bold text-[#0A0A0A]">
                      {currentStep.badge}
                    </span>
                    <span className="text-[#B8AD96]">Restro Sutra Flow</span>
                  </div>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentStep.step}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.25 }}
                      className="mt-5 rounded-2xl border border-[#D4AF37]/20 bg-[#12110E] p-5"
                    >
                      <div className="font-display text-xl font-bold text-[#D4AF37]">
                        {currentStep.screenTitle}
                      </div>
                      <p className="mt-2 text-sm text-[#FFF8E7]">{currentStep.screenBody}</p>
                      <p className="mt-3 text-xs text-[#B8AD96]">{currentStep.subtitle}</p>
                    </motion.div>
                  </AnimatePresence>

                  <div className="mt-4 grid grid-cols-5 gap-1.5">
                    {HOW_IT_WORKS_STEPS.map((s, idx) => (
                      <button
                        key={s.step}
                        onClick={() => setActiveStep(idx)}
                        className={`rounded-lg py-2 text-[11px] font-bold transition ${activeStep === idx
                          ? 'bg-[#D4AF37] text-[#0A0A0A]'
                          : 'bg-[#12110E] text-[#B8AD96] hover:text-[#FFF8E7]'
                          }`}
                      >
                        S{s.step}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: 4 Power Bullets */}
              <div className="space-y-4">
                {[
                  {
                    icon: Clock,
                    title: 'Kitchen Timer + LATE Red Alert',
                    desc: '15 minute se zyada hone par card RED glow + alert.',
                  },
                  {
                    icon: Package,
                    title: 'Stock Alert - Chicken < 3kg',
                    desc: 'Ingredient khatam hote hi dish auto SOLD OUT mark.',
                  },
                  {
                    icon: BellRing,
                    title: 'One-Tap Waiter Call - Table 5 Bula Raha Hai',
                    desc: 'Customer 1 tap kare, waiter ko exact table alert mile.',
                  },
                  {
                    icon: MapPin,
                    title: 'Location Verification - Bahar Se Order Blocked',
                    desc: '100m GPS boundary check, fake dine-in orders impossible.',
                  },
                ].map((b) => (
                  <div
                    key={b.title}
                    className="flex items-start gap-4 rounded-2xl border border-[#D4AF37]/20 bg-[#0A0A0A] p-4"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#D4AF37]">
                      <b.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-[#FFF8E7]">{b.title}</h3>
                      <p className="mt-0.5 text-xs text-[#B8AD96]">{b.desc}</p>
                    </div>
                  </div>
                ))}

                <Link
                  href="/kitchen"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#E87A24] px-6 py-3 text-xs font-bold text-[#0A0A0A]"
                >
                  Kitchen Screen Live Dekho <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: OWNER DASHBOARD PREVIEW */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold sm:text-4xl">
              Raat Ko Ghar Baithe Dekho, Aaj Kitna Bika.
            </h2>
            <p className="mt-2 text-sm text-[#B8AD96]">
              Cash / UPI / Card - Sab Alag Alag Dikhga. Koi Leakage Nahi.
            </p>
          </div>

          <motion.div
            whileHover={{ rotateX: 2, rotateY: -2, y: -5 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18 }}
            className="mt-10 rounded-3xl border border-[#D4AF37]/40 bg-[#12110E] p-6 sm:p-8 shadow-[0_25px_70px_rgba(212,175,55,0.12)]"
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#0A0A0A] p-4">
                <div className="text-xs text-[#B8AD96]">Total Sale Today</div>
                <div className="font-display mt-1 text-3xl font-bold text-[#D4AF37]">
                  <AnimatedCounter value={90600} />
                </div>
                <div className="mt-1 text-[11px] text-[#B8AD96]">
                  Mall Rs 52,180 • Purani Rs 38,420
                </div>
              </div>
              <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#0A0A0A] p-4">
                <div className="flex items-center justify-between text-xs text-[#B8AD96]">
                  <span>Top Dish</span>
                  <TrendingUp className="h-4 w-4 text-emerald-400" />
                </div>
                <div className="font-display mt-1 text-xl font-bold">Chicken Biryani</div>
                <div className="mt-1 text-xs font-semibold text-[#D4AF37]">142 plates</div>
              </div>
              <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#0A0A0A] p-4">
                <div className="flex items-center justify-between text-xs text-[#B8AD96]">
                  <span>Fastest Staff</span>
                  <Award className="h-4 w-4 text-[#D4AF37]" />
                </div>
                <div className="font-display mt-1 text-xl font-bold">Waiter Ali</div>
                <div className="mt-1 text-xs text-emerald-400">6 min avg</div>
              </div>
              <div className="rounded-2xl border border-[#0B3D2E] bg-[#0B3D2E]/35 p-4">
                <div className="text-xs text-emerald-300">Leakage Control</div>
                <div className="font-display mt-1 text-xl font-bold">0 Unbilled</div>
                <div className="mt-1 text-xs text-[#FFF8E7]/80">100% Kitchen-to-Bill Match</div>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#0A0A0A] p-4 text-xs">
                <div className="font-bold text-[#D4AF37] uppercase tracking-wider mb-2">
                  Live Orders
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>#1042 • Table 2 • Seekh Kebab + Veg Pizza</span>
                    <span className="text-emerald-400 font-bold">PREPARING</span>
                  </div>
                  <div className="flex justify-between">
                    <span>#1041 • Table 1 • Chicken Biryani + Paneer Tikka</span>
                    <span className="text-[#D4AF37] font-bold">READY</span>
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#0A0A0A] p-4 text-xs">
                <div className="font-bold text-[#D4AF37] uppercase tracking-wider mb-2">
                  Table Status
                </div>
                <div className="grid grid-cols-6 gap-2 text-center">
                  {['T1 OCC', 'T2 BILL', 'T3 OCC', 'T4 FREE', 'T5 FREE', 'T6 FREE'].map((t) => (
                    <div
                      key={t}
                      className="rounded-lg border border-[#D4AF37]/20 bg-[#12110E] py-2 font-bold text-[10px]"
                    >
                      {t}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 text-center">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#C9A227] px-6 py-3 text-xs font-bold text-[#0A0A0A]"
              >
                Open Live Owner Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        </section>

        {/* SECTION 5: WHATSAPP WAPAS-BULAO */}
        <section className="border-y border-[#D4AF37]/15 bg-[#12110E]/50 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid items-center gap-10 lg:grid-cols-2">
              {/* Left: WhatsApp Chat UI Mockup */}
              <div className="rounded-3xl border border-[#0B3D2E] bg-[#0A0A0A] p-5 shadow-2xl">
                <div className="flex items-center gap-2.5 border-b border-[#D4AF37]/15 pb-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0B3D2E] text-emerald-300">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold">Spice Garden • WhatsApp Bot</div>
                    <div className="text-[10px] text-emerald-400">Official Cloud API</div>
                  </div>
                </div>
                <div className="mt-4 space-y-3 text-xs">
                  <div className="max-w-[85%] rounded-2xl rounded-tl-none bg-[#0B3D2E]/70 p-3 text-[#FFF8E7]">
                    <div className="text-[10px] font-bold text-[#D4AF37] mb-1">3 Days After Visit</div>
                    &ldquo;Aapne Paneer Tikka try kiya tha, aaj 20% OFF - Code SAVE20&rdquo;
                  </div>
                  <div className="max-w-[85%] rounded-2xl rounded-tl-none bg-[#0B3D2E]/70 p-3 text-[#FFF8E7]">
                    <div className="text-[10px] font-bold text-[#D4AF37] mb-1">Birthday Automation</div>
                    &ldquo;Janamdin Mubarak! Aaj Spice Garden par Free Dessert paayein.&rdquo;
                  </div>
                  <div className="max-w-[85%] rounded-2xl rounded-tl-none bg-[#0B3D2E]/70 p-3 text-[#FFF8E7]">
                    <div className="text-[10px] font-bold text-[#D4AF37] mb-1">15 Din Baad</div>
                    &ldquo;Humne aapko miss kiya! Wapas aaiye aur special combo enjoy karein.&rdquo;
                  </div>
                </div>
              </div>

              {/* Right: Copy + CTA */}
              <div>
                <h2 className="font-display text-3xl font-bold sm:text-4xl">
                  Customer Ko Wapas Bulane Wala System
                </h2>
                <p className="mt-3 text-base text-[#D4AF37] font-semibold">
                  Naya customer lane me Rs 500 lagta hai, purane ko wapas bulane me Rs 0.
                </p>
                <ul className="mt-5 space-y-3 text-sm text-[#FFF8E7]/90">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-emerald-400" />
                    Own Ordering Link - 0% Commission, No Zomato/Swiggy
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-emerald-400" />
                    Auto WhatsApp Campaigns via n8n + Google Sheets
                  </li>
                </ul>
                <Link
                  href="/customers"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#E87A24] px-6 py-3 text-xs font-bold text-[#0A0A0A]"
                >
                  WhatsApp Automation Dekho <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 6: MULTI-BRANCH */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold sm:text-4xl">
              Ek Login, Saari Branches
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {[
              {
                name: 'Purani Branch',
                sale: 'Rs 38,420',
                paneer: 'Paneer Tikka Rs 320',
                biryani: 'Chicken Biryani AVAILABLE',
                avail: true,
                gst: '29AABCS1234F1Z5',
              },
              {
                name: 'Mall Branch',
                sale: 'Rs 52,180',
                paneer: 'Paneer Tikka Rs 340',
                biryani: 'Chicken Biryani SOLD OUT',
                avail: false,
                gst: '29AABCS1234F2Z4',
              },
            ].map((b) => (
              <TiltMenuCard
                key={b.name}
                className="rounded-2xl border border-[#D4AF37]/30 bg-[#12110E] p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Store className="h-5 w-5 text-[#D4AF37]" />
                    <h3 className="font-display text-2xl font-bold">{b.name}</h3>
                  </div>
                  <span className="rounded-full bg-[#D4AF37]/15 px-3 py-1 text-xs font-bold text-[#D4AF37]">
                    {b.sale}
                  </span>
                </div>
                <div className="mt-4 space-y-2 text-xs text-[#B8AD96]">
                  <div className="text-[#FFF8E7] font-semibold">{b.paneer}</div>
                  <div className={b.avail ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                    {b.biryani}
                  </div>
                  <div>Alag GST: {b.gst} • Separate UPI &amp; Z-Report</div>
                </div>
              </TiltMenuCard>
            ))}
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-3 text-xs text-[#FFF8E7]/90">
            <div className="rounded-xl border border-[#D4AF37]/15 bg-[#12110E] p-3.5">
              ✓ Menu Sync Ek Baar Banao, Sab Jagah Live
            </div>
            <div className="rounded-xl border border-[#D4AF37]/15 bg-[#12110E] p-3.5">
              ✓ Staff Sirf Apni Branch Dekhega
            </div>
            <div className="rounded-xl border border-[#D4AF37]/15 bg-[#12110E] p-3.5">
              ✓ 3rd Branch 1 Click Me Add
            </div>
          </div>

          <div className="mt-8 text-center">
            <Link
              href="/branches"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#C9A227] px-6 py-3 text-xs font-bold text-[#0A0A0A]"
            >
              Multi-Branch Control Dekho <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* SECTION 7: PRICING */}
        <section id="pricing" className="border-y border-[#D4AF37]/15 bg-[#12110E]/50 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className="font-display text-center text-3xl font-bold sm:text-4xl">
              Simple Pricing, Koi Chupa Hua Charge Nahi
            </h2>

            <div className="mt-10 grid items-center gap-6 md:grid-cols-3">
              {/* Starter */}
              <div className="rounded-3xl border border-[#D4AF37]/25 bg-[#0A0A0A] p-7">
                <h3 className="font-display text-2xl font-bold">Starter</h3>
                <div className="mt-4 font-display text-3xl font-bold text-[#D4AF37]">Rs 1,999/mo</div>
                <div className="text-xs text-[#B8AD96]">+ Rs 15,000 Setup</div>
                <ul className="mt-5 space-y-2.5 text-xs text-[#FFF8E7]/90">
                  <li>✓ QR Menu + Table Ordering</li>
                  <li>✓ Kitchen Display (KDS)</li>
                  <li>✓ Live Order Tracking</li>
                  <li>✓ Google Sheets Sync</li>
                </ul>
                <a
                  href="#final-cta"
                  className="mt-6 block w-full rounded-xl border border-[#D4AF37]/40 py-3 text-center text-xs font-bold hover:border-[#D4AF37]"
                >
                  Starter Choose Karo
                </a>
              </div>

              {/* Growth - Best Seller */}
              <div className="relative rounded-3xl border-2 border-[#D4AF37] bg-gradient-to-b from-[#1A1712] to-[#0A0A0A] p-8 shadow-[0_0_45px_rgba(212,175,55,0.2)] md:scale-105">
                <span className="absolute -top-3.5 right-6 rounded-full bg-[#D4AF37] px-3.5 py-1 text-[10px] font-extrabold text-[#0A0A0A]">
                  BEST SELLER
                </span>
                <h3 className="font-display text-2xl font-bold">Growth</h3>
                <div className="mt-4 font-display text-3xl font-bold text-[#D4AF37]">Rs 3,499/mo</div>
                <div className="text-xs text-[#B8AD96]">+ Rs 25,000 Setup</div>
                <ul className="mt-5 space-y-2.5 text-xs text-[#FFF8E7]">
                  <li>✓ Everything in Starter</li>
                  <li>✓ Leakage Control &amp; Staff Speed</li>
                  <li>✓ WhatsApp Wapas-Bulao (SAVE20)</li>
                  <li>✓ Own Ordering Link (0% Commission)</li>
                </ul>
                <a
                  href="#final-cta"
                  className="mt-6 block w-full rounded-xl bg-[#E87A24] py-3.5 text-center text-xs font-bold text-[#0A0A0A]"
                >
                  Growth Demo Book Karo
                </a>
              </div>

              {/* Brand */}
              <div className="rounded-3xl border border-[#D4AF37]/25 bg-[#0A0A0A] p-7">
                <h3 className="font-display text-2xl font-bold">Brand</h3>
                <div className="mt-4 font-display text-3xl font-bold text-[#D4AF37]">Rs 5,999/mo</div>
                <div className="text-xs text-[#B8AD96]">+ Rs 49,000 Setup</div>
                <ul className="mt-5 space-y-2.5 text-xs text-[#FFF8E7]/90">
                  <li>✓ Everything in Growth</li>
                  <li>✓ Multi-Branch Unlimited</li>
                  <li>✓ Menu Sync &amp; Price Overrides</li>
                  <li>✓ Separate &amp; Combined Z-Reports</li>
                </ul>
                <a
                  href="#final-cta"
                  className="mt-6 block w-full rounded-xl border border-[#D4AF37]/40 py-3 text-center text-xs font-bold hover:border-[#D4AF37]"
                >
                  Brand Plan Book Karo
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 8: TESTIMONIALS */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 className="font-display text-center text-3xl font-bold sm:text-4xl">
            Restaurant Owners Kya Bol Rahe Hain?
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                name: 'Vikram Malhotra',
                rest: 'Spice Garden Owner',
                quote:
                  'Pehle raat ko hisaab ke liye 1 ghanta lagta tha, ab 2 minute me pata chal jata hai kitna bika.',
                img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fm=webp&w=120&q=75',
              },
              {
                name: 'Rohan Deshmukh',
                rest: 'Mall Branch Owner',
                quote:
                  'Ab mujhe dono branch ke liye call nahi karna padta, ek screen par sab dikhta hai.',
                img: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fm=webp&w=120&q=75',
              },
              {
                name: 'Ananya Verma',
                rest: 'Cafe Owner',
                quote:
                  'WhatsApp offer se purane customers wapas aane lage, Zomato ko commission dena band ho gaya.',
                img: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fm=webp&w=120&q=75',
              },
            ].map((t) => (
              <div
                key={t.name}
                className="rounded-2xl border border-[#D4AF37]/20 bg-[#12110E] p-6"
              >
                <div className="flex gap-1 text-[#D4AF37]">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className="h-4 w-4 fill-[#D4AF37]" />
                  ))}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#FFF8E7]/90">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="mt-5 flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={t.img}
                    alt={t.name}
                    loading="lazy"
                    width={40}
                    height={40}
                    className="h-10 w-10 rounded-full object-cover border border-[#D4AF37]/40"
                  />
                  <div>
                    <div className="text-xs font-bold text-[#FFF8E7]">{t.name}</div>
                    <div className="text-[11px] text-[#D4AF37]">{t.rest}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center">
            <Link
              href="/menu/spice-garden"
              className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/40 px-6 py-3 text-xs font-bold hover:border-[#D4AF37]"
            >
              Spice Garden Ka Live Menu Dekho <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* SECTION 9: FAQ */}
        <section id="faq" className="border-y border-[#D4AF37]/15 bg-[#12110E]/50 py-16">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 className="font-display text-center text-3xl font-bold sm:text-4xl">
              Aapke Sawaal, Seedhe Jawaab
            </h2>

            <div className="mt-8 space-y-3">
              {FAQS.map((f, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={f.q}
                    className="rounded-2xl border border-[#D4AF37]/20 bg-[#0A0A0A] overflow-hidden"
                  >
                    <button
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold"
                    >
                      <span>{f.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#D4AF37] transition-transform ${isOpen ? 'rotate-180' : ''
                          }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-[#D4AF37]/10 px-5 py-3.5 text-xs leading-relaxed text-[#B8AD96]">
                        {f.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-8 text-center">
              <a
                href="#final-cta"
                className="inline-flex items-center gap-2 rounded-xl bg-[#E87A24] px-6 py-3 text-xs font-bold text-[#0A0A0A]"
              >
                Koi Aur Sawaal? Demo Book Karo
              </a>
            </div>
          </div>
        </section>

        {/* SECTION 10: FINAL CTA + FOOTER */}
        <section id="final-cta" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="rounded-3xl border border-[#D4AF37]/45 bg-gradient-to-br from-[#12110E] via-[#0A0A0A] to-[#0B3D2E]/35 p-10 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold gold-gradient-text sm:text-5xl">
              Aaj Hi Apne Restaurant Ka FREE Demo Lo
            </h2>
            <p className="mt-3 text-sm text-[#B8AD96] sm:text-base">
              Setup 2 din me. Staff training free.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-4">
              <a
                href="https://wa.me/919876543210?text=Hi%20Restro%20Sutra%2C%20I%20want%20a%20FREE%20demo%20for%20my%20restaurant"
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#C9A227] px-7 py-3.5 text-sm font-bold text-[#0A0A0A] shadow-[0_10px_30px_rgba(212,175,55,0.3)]"
              >
                WhatsApp Par Demo Book Karo
              </a>
              <Link
                href="/menu/spice-garden"
                className="rounded-xl border border-[#D4AF37]/50 bg-[#12110E] px-7 py-3.5 text-sm font-semibold text-[#FFF8E7] hover:border-[#D4AF37]"
              >
                Live Demo Dekho
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#D4AF37]/25 bg-gradient-to-b from-[#0A0A0A] to-[#050504] pt-14 pb-8 text-xs text-[#B8AD96]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {/* Column 1: Brand & Trust */}
            <div className="space-y-4">
              <Link href="/" className="flex items-center gap-3 group">
                <div className="h-10 w-10 overflow-hidden rounded-xl border border-[#D4AF37]/50 bg-black shadow-[0_0_16px_rgba(212,175,55,0.3)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logo.webp" alt="Restro Sutra" width={40} height={40} loading="lazy" className="h-full w-full object-cover" />
                </div>
                <div>
                  <div className="font-display text-lg font-bold gold-gradient-text">Restro Sutra</div>
                  <div className="text-[11px] text-[#D4AF37]">Ek Sutra, Pura Restaurant.</div>
                </div>
              </Link>
              <p className="leading-relaxed text-[#B8AD96]">
                0% commission QR ordering, real-time Kitchen Display (KDS), and multi-branch POS built for modern Indian restaurants.
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#12110E] px-3 py-1.5 text-[11px] font-semibold text-[#D4AF37]">
                ★★★★★ 4.9 • 50+ Restaurants Live
              </div>
            </div>

            {/* Column 2: Product & Live Demos */}
            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#FFF8E7]">
                Product &amp; Demos
              </h3>
              <ul className="mt-4 space-y-2.5">
                <li>
                  <Link href="/menu/spice-garden" className="hover:text-[#D4AF37] transition">
                    Customer QR Menu (Live)
                  </Link>
                </li>
                <li>
                  <Link href="/kitchen" className="hover:text-[#D4AF37] transition">
                    Kitchen Display System (KDS)
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="hover:text-[#D4AF37] transition">
                    Owner Analytics Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/branches" className="hover:text-[#D4AF37] transition">
                    Multi-Branch Management
                  </Link>
                </li>
                <li>
                  <Link href="/billing" className="hover:text-[#D4AF37] transition">
                    Split Billing &amp; Z-Reports
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Resources & Access */}
            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#FFF8E7]">
                Platform
              </h3>
              <ul className="mt-4 space-y-2.5">
                <li>
                  <a href="#features" className="hover:text-[#D4AF37] transition">
                    Features &amp; Leakage Control
                  </a>
                </li>
                <li>
                  <a href="#demo" className="hover:text-[#D4AF37] transition">
                    How It Works (5 Steps)
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="hover:text-[#D4AF37] transition">
                    Transparent Pricing Plans
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-[#D4AF37] transition">
                    Frequently Asked Questions
                  </a>
                </li>
                <li>
                  <Link href="/login" className="hover:text-[#D4AF37] transition">
                    Staff &amp; Owner Login
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 4: Contact & Direct Demo */}
            <div className="space-y-4">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#FFF8E7]">
                Book Your Free Setup
              </h3>
              <div className="space-y-2 text-[#B8AD96]">
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>+91 98765 43210</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>hello@restrosutra.in</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>Bengaluru • Pan-India Onboarding</span>
                </div>
              </div>
              <a
                href="https://wa.me/919876543210?text=Hi%20Restro%20Sutra%2C%20I%20want%20a%20FREE%20demo%20for%20my%20restaurant"
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#C9A227] px-4 py-2.5 text-xs font-bold text-[#0A0A0A] shadow-[0_6px_20px_rgba(212,175,55,0.25)] transition hover:brightness-110"
              >
                WhatsApp Par Demo Book Karo
              </a>
            </div>
          </div>

          {/* Bottom Legal & Status Bar */}
          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#D4AF37]/15 pt-6 text-[11px] sm:flex-row">
            <div>© {new Date().getFullYear()} Restro Sutra. All rights reserved.</div>
            <div className="text-[#D4AF37] font-medium">
              Ek QR Se Pura Restaurant Chalega, Ek Sutra Se Saari Branches.
            </div>
            <div className="flex items-center gap-2 text-emerald-400 font-semibold">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              All Systems Operational
            </div>
          </div>
        </div>
      </footer>

      {/* PHASE 3: MOBILE THUMB-ZONE STICKY CTA BAR (min 56px buttons) */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#D4AF37]/30 bg-[#0A0A0A]/95 p-2.5 backdrop-blur-md md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-2 gap-2.5">
          <a
            href="tel:+919876543210"
            className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#12110E] text-sm font-bold text-[#FFF8E7] active:scale-95"
          >
            <Phone className="h-4 w-4 text-[#D4AF37]" />
            Call Now
          </a>
          <a
            href="https://wa.me/919876543210?text=Hi%2C%20I%20want%20to%20enquire"
            target="_blank"
            rel="noreferrer"
            className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#C9A227] text-sm font-bold text-[#0A0A0A] active:scale-95"
          >
            <MessageSquare className="h-4 w-4" />
            WhatsApp
          </a>
        </div>
      </div>

      {/* PHASE 4: 30s DELAYED / EXIT-INTENT POPUP (Zero popups in first 5s) */}
      <AnimatePresence>
        {showEnquiryModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          >
            <div className="relative w-full max-w-md rounded-3xl border border-[#D4AF37]/45 bg-[#12110E] p-7 shadow-2xl">
              <button
                type="button"
                aria-label="Close popup"
                onClick={() => setShowEnquiryModal(false)}
                className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#1A1712] text-[#FFF8E7] hover:border-[#D4AF37]"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
                Free 2-Day Restaurant Setup
              </div>
              <h3 className="font-display mt-2 text-2xl font-bold text-[#FFF8E7]">
                Apne Restaurant Ka Live Demo Dekhein
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#B8AD96]">
                0% commission QR ordering, Kitchen KDS, aur WhatsApp Wapas-Bulao automation — 2 din me live.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <a
                  href="tel:+919876543210"
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#0A0A0A] text-xs font-bold text-[#FFF8E7]"
                >
                  <Phone className="h-4 w-4 text-[#D4AF37]" /> Call Now
                </a>
                <a
                  href="https://wa.me/919876543210?text=Hi%2C%20I%20want%20to%20enquire"
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#E87A24] text-xs font-bold text-[#0A0A0A]"
                >
                  <MessageSquare className="h-4 w-4" /> WhatsApp
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
