'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  Clock,
  Package,
  BellRing,
  MapPin,
  TrendingUp,
  Award,
  MessageSquare,
  ChevronDown,
  Phone,
  Mail,
  X,
} from 'lucide-react';
import {
  AnimatedCounter,
  Floating3DQR,
  GoldDustParticles,
} from '@/components/ui/LuxuryEffects';
import { Navbar } from '@/components/ui/Navbar';

const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    title: 'Scan QR',
    subtitle: 'Customer scans Table #3 QR — no app download needed.',
    screenTitle: 'Spice Garden • Table #3',
    screenBody: 'Spice Garden Club: 3/5 Stamps • 2 more for FREE Signature Biryani',
    badge: 'Step 1/5',
  },
  {
    step: 2,
    title: 'Menu + Customize',
    subtitle: 'Signature Chicken Biryani at top + Onion, Cheese, Extra Sauce.',
    screenTitle: '⭐ Signature Chicken Biryani',
    screenBody: 'Rs 650 • + Extra Raita (Rs 30) • No Onion',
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
    subtitle: 'Live KDS card with running prep timer & LATE alert.',
    screenTitle: 'Kitchen Display (KDS)',
    screenBody: 'Status: PREPARING • Elapsed: 04:12 • Table #3',
    badge: 'Step 4/5',
  },
  {
    step: 5,
    title: 'Bill + 1-Tap Feedback',
    subtitle: 'Split UPI bill + Taste ⭐ & Service ⭐ in 1 tap.',
    screenTitle: '1 Bill = 1 Loyalty Stamp',
    screenBody: 'Spice Garden Club: 4/5 Stamps • Taste 5★ Service 5★',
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

/**
 * Minimal 3-Color Luxury Homepage:
 * 1. Primary: Royal Gold (#D4AF37)
 * 2. Secondary: Obsidian Black (#14110E / #1E1914)
 * 3. Accent Text/Surface: Warm Ivory Cream (#FFF9ED / #D6C7AE)
 */
export default function HomePage() {

  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);
  const currentStep = HOW_IT_WORKS_STEPS[activeStep];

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
    <div className="min-h-screen bg-[#14110E] pb-24 md:pb-0 text-[#FFF9ED] scroll-smooth">
      <Navbar />

      <main>
        {/* SECTION 1: HERO (Minimal 3-Color) */}
        <section className="relative overflow-hidden border-b border-[#D4AF37]/20 pt-10 pb-8 sm:pt-16">
          <GoldDustParticles />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-[#D4AF37]">
                  <Sparkles className="h-3.5 w-3.5" />
                  SPICE GARDEN ME LIVE CHAL RAHA HAI
                </div>

                <h1 className="font-display mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-[#FFF9ED] sm:text-6xl">
                  Ek QR Se Pura Restaurant Chalega.
                </h1>

                <p className="mt-4 max-w-xl text-base leading-relaxed text-[#D6C7AE] sm:text-lg">
                  Paper chit band. Leakage band. Zomato ko 25% commission band.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    href="/menu/spice-garden"
                    className="inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-[#D4AF37] px-7 py-3.5 text-sm font-bold text-[#14110E] shadow-[0_10px_30px_rgba(212,175,55,0.28)] transition hover:brightness-110 active:scale-[0.98]"
                  >
                    Live Demo Dekho
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/reserve"
                    className="inline-flex min-h-[52px] items-center gap-2 rounded-xl border border-[#D4AF37]/45 bg-[#1E1914] px-6 py-3.5 text-sm font-bold text-[#FFF9ED] transition hover:border-[#D4AF37] hover:bg-[#28211A] active:scale-[0.98]"
                  >
                    Book a Table
                    <ArrowRight className="h-4 w-4 text-[#D4AF37]" />
                  </Link>
                </div>

                <p className="mt-5 text-xs font-semibold tracking-wide text-[#D4AF37]">
                  Live Demo - Spice Garden | QR se lekar Billing tak
                </p>
              </motion.div>

              {/* Right: 3D Floating QR + Minimal Live Phone Menu */}
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="flex flex-col items-center justify-center gap-5 sm:flex-row"
              >
                <Floating3DQR label="Scan Table #1 QR" />

                <div className="w-full max-w-[270px] rounded-[2rem] border border-[#D4AF37]/45 bg-[#1E1914] p-4 shadow-2xl">
                  <div className="flex items-center justify-between border-b border-[#D4AF37]/20 pb-2.5">
                    <div>
                      <div className="font-display text-sm font-bold text-[#FFF9ED]">Spice Garden</div>
                      <div className="text-[10px] text-[#D4AF37]">Club: 3/5 Stamps</div>
                    </div>
                    <span className="rounded-full border border-[#D4AF37]/40 px-2 py-0.5 text-[10px] font-bold text-[#D4AF37]">
                      LIVE
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {[
                      { name: '⭐ Chicken Biryani', price: 650, tag: 'Signature' },
                      { name: 'Paneer Tikka', price: 260 },
                      { name: 'Veg Pizza', price: 320 },
                    ].map((dish) => (
                      <div
                        key={dish.name}
                        className="flex items-center justify-between rounded-xl border border-[#D4AF37]/20 bg-[#14110E] p-2.5"
                      >
                        <div>
                          <div className="text-xs font-semibold text-[#FFF9ED]">{dish.name}</div>
                          <div className="text-[11px] font-bold text-[#D4AF37]">Rs {dish.price}</div>
                        </div>
                        <Link
                          href="/menu/spice-garden"
                          className="rounded-lg bg-[#D4AF37] px-2.5 py-1 text-[10px] font-bold text-[#14110E]"
                        >
                          + Add
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>

            <div className="mt-12 overflow-hidden border-t border-[#D4AF37]/15 pt-4">
              <div className="animate-marquee flex w-max whitespace-nowrap text-xs font-semibold tracking-widest text-[#D4AF37]/90 uppercase">
                <span className="mr-10">
                  QR Ordering • Kitchen Display • Loyalty Stamp Card • 1-Tap Feedback • Cash / UPI / Card
                </span>
                <span className="mr-10">
                  QR Ordering • Kitchen Display • Loyalty Stamp Card • 1-Tap Feedback • Cash / UPI / Card
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: PROBLEM */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 className="font-display text-center text-3xl font-bold sm:text-4xl">
            Kya Ye Aapke Saath Bhi Hota Hai?
          </h2>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { tag: 'Table 3', text: '2 Biryani order hui, kitchen me 1 pahuchi' },
              { tag: 'Table 7', text: 'Bill ke liye 20 minute wait' },
              { tag: 'Owner', text: 'Raat ko pata hi nahi aaj Rs 1,165 kaha leak hua' },
            ].map((card) => (
              <div
                key={card.tag}
                className="rounded-2xl border border-[#D4AF37]/30 bg-[#1E1914] p-6"
              >
                <span className="inline-block rounded-full border border-[#D4AF37]/40 px-3 py-1 text-xs font-bold text-[#D4AF37]">
                  {card.tag}
                </span>
                <p className="font-display mt-4 text-xl font-semibold text-[#FFF9ED]">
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
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-6 py-3 text-xs font-bold text-[#14110E]"
            >
              System Live Dekho <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* SECTION 3: HOW IT WORKS + LOYALTY STAMP CARD */}
        <section id="demo" className="border-y border-[#D4AF37]/15 bg-[#1E1914]/55 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className="font-display text-center text-3xl font-bold sm:text-4xl">
              Sirf 5 Steps Me Pura Restaurant
            </h2>

            <div className="mt-10 grid items-center gap-10 lg:grid-cols-2">
              <div className="flex flex-col items-center">
                <div className="w-full max-w-sm rounded-[2rem] border border-[#D4AF37]/45 bg-[#14110E] p-6 shadow-2xl">
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-full bg-[#D4AF37] px-3 py-0.5 font-bold text-[#14110E]">
                      {currentStep.badge}
                    </span>
                    <span className="text-[#D6C7AE]">Spice Garden Club</span>
                  </div>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentStep.step}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.25 }}
                      className="mt-5 rounded-2xl border border-[#D4AF37]/25 bg-[#1E1914] p-5"
                    >
                      <div className="font-display text-xl font-bold text-[#D4AF37]">
                        {currentStep.screenTitle}
                      </div>
                      <p className="mt-2 text-sm text-[#FFF9ED]">{currentStep.screenBody}</p>
                      <p className="mt-3 text-xs text-[#D6C7AE]">{currentStep.subtitle}</p>
                    </motion.div>
                  </AnimatePresence>

                  <div className="mt-4 grid grid-cols-5 gap-1.5">
                    {HOW_IT_WORKS_STEPS.map((s, idx) => (
                      <button
                        key={s.step}
                        onClick={() => setActiveStep(idx)}
                        className={`rounded-lg py-2 text-[11px] font-bold transition ${
                          activeStep === idx
                            ? 'bg-[#D4AF37] text-[#14110E]'
                            : 'bg-[#1E1914] text-[#D6C7AE] hover:text-[#FFF9ED]'
                        }`}
                      >
                        S{s.step}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {[
                  {
                    icon: Sparkles,
                    title: 'Loyalty Stamp Card — Spice Garden Club',
                    desc: '1 Bill = 1 Stamp, 5 Stamps = FREE Signature Biryani. Customer ko upar 3/5 dikhta hai.',
                  },
                  {
                    icon: Clock,
                    title: 'Kitchen Timer + LATE Alert',
                    desc: '15 minute se zyada hone par card RED alert deta hai.',
                  },
                  {
                    icon: Package,
                    title: 'Stock Alert - Chicken < 3kg',
                    desc: 'Ingredient khatam hote hi dish auto SOLD OUT mark.',
                  },
                  {
                    icon: BellRing,
                    title: '1-Tap Waiter Call & 100m Location Lock',
                    desc: 'Bahar se fake order blocked, table se 1 tap me waiter call.',
                  },
                ].map((b) => (
                  <div
                    key={b.title}
                    className="flex items-start gap-4 rounded-2xl border border-[#D4AF37]/20 bg-[#14110E] p-4"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#D4AF37]">
                      <b.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-[#FFF9ED]">{b.title}</h3>
                      <p className="mt-0.5 text-xs text-[#D6C7AE]">{b.desc}</p>
                    </div>
                  </div>
                ))}

                <Link
                  href="/kitchen"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-6 py-3 text-xs font-bold text-[#14110E]"
                >
                  Kitchen Screen Live Dekho <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: OWNER DASHBOARD PREVIEW (Simple, Single-Restaurant Focus) */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold sm:text-4xl">
              Raat Ko Ghar Baithe Dekho, Aaj Kitna Bika.
            </h2>
            <p className="mt-2 text-sm text-[#D6C7AE]">
              Cash / UPI / Card - Sab Alag Alag Dikhega. Koi Leakage Nahi.
            </p>
          </div>

          <div className="mt-10 rounded-3xl border border-[#D4AF37]/40 bg-[#1E1914] p-6 sm:p-8 shadow-2xl">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#14110E] p-4">
                <div className="text-xs text-[#D6C7AE]">Today Sale (Spice Garden)</div>
                <div className="font-display mt-1 text-3xl font-bold text-[#D4AF37]">
                  <AnimatedCounter value={38420} />
                </div>
                <div className="mt-1 text-[11px] text-[#D6C7AE]">UPI • Cash • Card alag-alag</div>
              </div>
              <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#14110E] p-4">
                <div className="flex items-center justify-between text-xs text-[#D6C7AE]">
                  <span>⭐ Signature Dish</span>
                  <TrendingUp className="h-4 w-4 text-[#D4AF37]" />
                </div>
                <div className="font-display mt-1 text-xl font-bold">Chicken Biryani</div>
                <div className="mt-1 text-xs font-semibold text-[#D4AF37]">142 plates</div>
              </div>
              <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#14110E] p-4">
                <div className="flex items-center justify-between text-xs text-[#D6C7AE]">
                  <span>Fastest Staff</span>
                  <Award className="h-4 w-4 text-[#D4AF37]" />
                </div>
                <div className="font-display mt-1 text-xl font-bold">Waiter Ali</div>
                <div className="mt-1 text-xs text-[#D6C7AE]">6 min avg</div>
              </div>
              <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#14110E] p-4">
                <div className="text-xs text-[#D4AF37]">1-Tap Customer Feedback</div>
                <div className="font-display mt-1 text-xl font-bold text-[#FFF9ED]">
                  Taste 4.8★ | Service 4.4★
                </div>
                <div className="mt-1 text-xs text-[#D6C7AE]">0 Unbilled Leakage</div>
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-[#D6C7AE]">
              Multi-Branch &amp; Separate Z-Reports — Growth &amp; Brand Plan me available hai.
            </p>

            <div className="mt-5 text-center">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-6 py-3 text-xs font-bold text-[#14110E]"
              >
                Open Live Owner Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* SECTION 5: WHATSAPP WAPAS-BULAO (Simple, 1 Message) */}
        <section className="border-y border-[#D4AF37]/15 bg-[#1E1914]/55 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid items-center gap-10 lg:grid-cols-2">
              <div className="rounded-3xl border border-[#D4AF37]/30 bg-[#14110E] p-6 shadow-xl">
                <div className="flex items-center gap-2.5 border-b border-[#D4AF37]/15 pb-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D4AF37]/20 text-[#D4AF37]">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#FFF9ED]">Spice Garden</div>
                    <div className="text-[10px] text-[#D4AF37]">3 Din Baad Auto Offer</div>
                  </div>
                </div>
                <div className="mt-4 rounded-2xl rounded-tl-none border border-[#D4AF37]/25 bg-[#1E1914] p-4 text-sm text-[#FFF9ED]">
                  &ldquo;3 din baad: Aapne Paneer Tikka try kiya tha, aaj 20% OFF — Code SAVE20&rdquo;
                </div>
              </div>

              <div>
                <h2 className="font-display text-3xl font-bold sm:text-4xl">
                  Purana Customer Wapas Aayega.
                </h2>
                <p className="mt-3 text-base text-[#D4AF37] font-semibold">
                  Naya customer lane me Rs 500 lagta hai, purane ko wapas bulane me Rs 0.
                </p>
                <p className="mt-3 text-sm text-[#D6C7AE]">
                  Apna direct QR ordering link — 0% commission, bina kisi extra headache ke.
                </p>
                <Link
                  href="/customers"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-6 py-3 text-xs font-bold text-[#14110E]"
                >
                  Customer Retention Dekho <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 6: PRICING (No Setup Charge, Clear Offer) */}
        <section id="pricing" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold sm:text-4xl">
              Simple Pricing, Koi Chupa Hua Charge Nahi
            </h2>
            <p className="mt-2 inline-block rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-4 py-1 text-xs font-bold text-[#D4AF37]">
              Setup FREE for first 10 restaurants
            </p>
          </div>

          <div className="mt-10 grid items-center gap-6 md:grid-cols-3">
            <div className="rounded-3xl border border-[#D4AF37]/25 bg-[#1E1914] p-7">
              <h3 className="font-display text-2xl font-bold">Starter</h3>
              <div className="mt-4 font-display text-3xl font-bold text-[#D4AF37]">Rs 1,999/mo</div>
              <ul className="mt-5 space-y-2.5 text-xs text-[#D6C7AE]">
                <li>✓ QR Menu + Table Ordering</li>
                <li>✓ Kitchen Display (KDS)</li>
                <li>✓ Loyalty Stamp Card + 1-Tap Feedback</li>
              </ul>
              <a
                href="#final-cta"
                className="mt-6 block w-full rounded-xl border border-[#D4AF37]/40 py-3 text-center text-xs font-bold hover:border-[#D4AF37]"
              >
                Starter Choose Karo
              </a>
            </div>

            <div className="relative rounded-3xl border-2 border-[#D4AF37] bg-[#1E1914] p-8 shadow-[0_0_40px_rgba(212,175,55,0.16)] md:scale-105">
              <span className="absolute -top-3.5 right-6 rounded-full bg-[#D4AF37] px-3.5 py-1 text-[10px] font-extrabold text-[#14110E]">
                BEST SELLER
              </span>
              <h3 className="font-display text-2xl font-bold">Growth</h3>
              <div className="mt-4 font-display text-3xl font-bold text-[#D4AF37]">Rs 3,499/mo</div>
              <ul className="mt-5 space-y-2.5 text-xs text-[#FFF9ED]">
                <li>✓ Everything in Starter</li>
                <li>✓ Leakage Control &amp; Stock Alerts</li>
                <li>✓ WhatsApp Wapas-Bulao (SAVE20)</li>
              </ul>
              <a
                href="#final-cta"
                className="mt-6 block w-full rounded-xl bg-[#D4AF37] py-3.5 text-center text-xs font-bold text-[#14110E]"
              >
                Growth Demo Book Karo
              </a>
            </div>

            <div className="rounded-3xl border border-[#D4AF37]/25 bg-[#1E1914] p-7">
              <h3 className="font-display text-2xl font-bold">Brand</h3>
              <div className="mt-4 font-display text-3xl font-bold text-[#D4AF37]">Rs 5,999/mo</div>
              <ul className="mt-5 space-y-2.5 text-xs text-[#D6C7AE]">
                <li>✓ Everything in Growth</li>
                <li>✓ Multi-Branch Unlimited</li>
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
        </section>

        {/* SECTION 7: SINGLE HONEST TESTIMONIAL */}
        <section className="border-y border-[#D4AF37]/15 bg-[#1E1914]/55 py-14">
          <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
            <p className="font-display text-2xl font-semibold leading-relaxed text-[#FFF9ED] sm:text-3xl">
              &ldquo;Pehle hisaab ke liye 1 ghanta lagta tha, ab 2 minute me pata chal jata hai.&rdquo;
            </p>
            <div className="mt-4 text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
              — Spice Garden Owner
            </div>
          </div>
        </section>

        {/* SECTION 8: FAQ */}
        <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <h2 className="font-display text-center text-3xl font-bold sm:text-4xl">
            Aapke Sawaal, Seedhe Jawaab
          </h2>

          <div className="mt-8 space-y-3">
            {FAQS.map((f, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={f.q}
                  className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] overflow-hidden"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold"
                  >
                    <span>{f.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#D4AF37] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#D4AF37]/15 px-5 py-3.5 text-xs leading-relaxed text-[#D6C7AE]">
                      {f.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 9: FINAL CTA */}
        <section id="final-cta" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
          <div className="rounded-3xl border border-[#D4AF37]/45 bg-[#1E1914] p-10 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold gold-gradient-text sm:text-5xl">
              Aaj Hi Apne Restaurant Ka FREE Demo Lo
            </h2>
            <p className="mt-3 text-sm text-[#D6C7AE] sm:text-base">
              Setup 2 din me. Staff training free.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-4">
              <a
                href="https://wa.me/919876543210?text=Hi%2C%20I%20want%20to%20enquire"
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-[#D4AF37] px-7 py-3.5 text-sm font-bold text-[#14110E]"
              >
                WhatsApp Par Demo Book Karo
              </a>
              <Link
                href="/menu/spice-garden"
                className="rounded-xl border border-[#D4AF37]/50 bg-[#14110E] px-7 py-3.5 text-sm font-semibold text-[#FFF9ED] hover:border-[#D4AF37]"
              >
                Live Demo Dekho
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* MINIMAL 3-COLOR FOOTER */}
      <footer className="border-t border-[#D4AF37]/25 bg-[#14110E] pt-12 pb-8 text-xs text-[#D6C7AE]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="h-9 w-9 overflow-hidden rounded-lg border border-[#D4AF37]/50 bg-black">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logo.webp" alt="RestoNexa" width={36} height={36} loading="lazy" className="h-full w-full object-cover" />
                </div>
                <div className="font-display text-lg font-bold gold-gradient-text">RestoNexa</div>
              </Link>
              <p className="leading-relaxed">
                Live Demo - Spice Garden | QR se lekar Billing tak.
              </p>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#FFF9ED]">
                Live Demo
              </h3>
              <ul className="mt-3 space-y-2">
                <li><Link href="/menu/spice-garden" className="hover:text-[#D4AF37]">Customer QR Menu</Link></li>
                <li><Link href="/reserve" className="hover:text-[#D4AF37]">Book a Table &amp; Pre-Order</Link></li>
                <li><Link href="/my-orders" className="hover:text-[#D4AF37]">My Order History</Link></li>
                <li><Link href="/kitchen" className="hover:text-[#D4AF37]">Kitchen Display (KDS)</Link></li>
                <li><Link href="/dashboard" className="hover:text-[#D4AF37]">Owner Dashboard</Link></li>
                <li><Link href="/billing" className="hover:text-[#D4AF37]">Billing &amp; Z-Reports</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#FFF9ED]">
                Links
              </h3>
              <ul className="mt-3 space-y-2">
                <li><a href="#features" className="hover:text-[#D4AF37]">Features</a></li>
                <li><a href="#pricing" className="hover:text-[#D4AF37]">Pricing</a></li>
                <li><a href="#faq" className="hover:text-[#D4AF37]">FAQ</a></li>
                <li><Link href="/login" className="hover:text-[#D4AF37]">Login / Sign Up</Link></li>
                <li><Link href="/privacy" className="hover:text-[#D4AF37]">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-[#D4AF37]">Terms of Service</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#FFF9ED]">
                Contact
              </h3>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>+91 98765 43210</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>hello@restonexa.in</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>Bengaluru, India</span>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#D4AF37]/15 pt-6 text-[11px] sm:flex-row">
            <div>© {new Date().getFullYear()} RestoNexa. All rights reserved.</div>
            <div className="text-[#D4AF37] font-medium">
              Ek QR Se Pura Restaurant Chalega.
            </div>
          </div>
        </div>
      </footer>

      {/* MOBILE THUMB-ZONE STICKY BAR (56px buttons) */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#D4AF37]/30 bg-[#14110E]/95 p-2.5 backdrop-blur-md md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-2 gap-2.5">
          <a
            href="tel:+919876543210"
            className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#1E1914] text-sm font-bold text-[#FFF9ED]"
          >
            <Phone className="h-4 w-4 text-[#D4AF37]" />
            Call Now
          </a>
          <a
            href="https://wa.me/919876543210?text=Hi%2C%20I%20want%20to%20enquire"
            target="_blank"
            rel="noreferrer"
            className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-sm font-bold text-[#14110E]"
          >
            <MessageSquare className="h-4 w-4" />
            WhatsApp
          </a>
        </div>
      </div>

      {/* 30s / EXIT-INTENT ENQUIRY POPUP */}
      <AnimatePresence>
        {showEnquiryModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          >
            <div className="relative w-full max-w-md rounded-3xl border border-[#D4AF37]/45 bg-[#1E1914] p-7 shadow-2xl">
              <button
                type="button"
                aria-label="Close popup"
                onClick={() => setShowEnquiryModal(false)}
                className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#14110E] text-[#FFF9ED] hover:border-[#D4AF37]"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
                Setup FREE for First 10 Restaurants
              </div>
              <h3 className="font-display mt-2 text-2xl font-bold text-[#FFF9ED]">
                Apne Restaurant Ka Live Demo Dekhein
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#D6C7AE]">
                QR Ordering, Kitchen KDS, aur Loyalty Stamp Card — 2 din me live.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <a
                  href="tel:+919876543210"
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#14110E] text-xs font-bold text-[#FFF9ED]"
                >
                  <Phone className="h-4 w-4 text-[#D4AF37]" /> Call Now
                </a>
                <a
                  href="https://wa.me/919876543210?text=Hi%2C%20I%20want%20to%20enquire"
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-xs font-bold text-[#14110E]"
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
