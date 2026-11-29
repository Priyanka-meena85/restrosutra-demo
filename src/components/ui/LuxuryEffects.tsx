'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { QrCode } from 'lucide-react';

const PARTICLES = [
  { left: '8%', top: '20%', delay: '0s', size: 3 },
  { left: '18%', top: '72%', delay: '1.2s', size: 2 },
  { left: '34%', top: '15%', delay: '0.6s', size: 4 },
  { left: '48%', top: '80%', delay: '2.1s', size: 2.5 },
  { left: '63%', top: '24%', delay: '1.5s', size: 3 },
  { left: '76%', top: '65%', delay: '0.4s', size: 3.5 },
  { left: '89%', top: '30%', delay: '1.9s', size: 2.5 },
  { left: '92%', top: '78%', delay: '0.9s', size: 3 },
];

export function GoldDustParticles() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {PARTICLES.map((p, idx) => (
        <span
          key={idx}
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            animationDelay: p.delay,
          }}
          className="gold-particle absolute rounded-full bg-[#D4AF37] blur-[0.4px]"
        />
      ))}
    </div>
  );
}

export function Floating3DQR({ label = 'Table #1 • Spice Garden' }: { label?: string }) {
  return (
    <div className="perspective-[1000px] flex items-center justify-center">
      <div className="animate-float-3d relative flex h-56 w-52 flex-col items-center justify-center rounded-3xl border border-[#D4AF37]/50 bg-gradient-to-br from-[#28211A] via-[#0F0E0B] to-[#14110E] p-5 shadow-[0_25px_60px_rgba(212,175,55,0.22)]">
        <div className="absolute -inset-0.5 rounded-3xl bg-gradient-to-tr from-[#D4AF37]/20 via-transparent to-[#D4AF37]/15 blur-md -z-10" />
        <div className="flex h-36 w-36 items-center justify-center rounded-2xl bg-[#FFF9ED] p-3 shadow-inner">
          <QrCode className="h-full w-full text-[#14110E]" strokeWidth={1.6} />
        </div>
        <span className="mt-3 text-[11px] font-bold tracking-wider text-[#D4AF37] uppercase">
          {label}
        </span>
      </div>
    </div>
  );
}

export function SteamOverlay() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center gap-2 overflow-hidden pt-1">
      <div className="steam-wisp h-6 w-1.5 rounded-full bg-gradient-to-t from-[#FFF9ED]/35 to-transparent blur-[2px]" />
      <div className="steam-wisp-delayed h-7 w-2 rounded-full bg-gradient-to-t from-[#FFF9ED]/30 to-transparent blur-[2.5px]" />
    </div>
  );
}

export function TiltMenuCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ type: 'spring', stiffness: 220, damping: 20 }}
      whileHover={{
        y: -4,
        rotateX: 2,
        rotateY: -2,
        boxShadow: '0 14px 32px rgba(212, 175, 55, 0.18)',
      }}
      className={`transition-colors ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCounter({ value, prefix = 'Rs ' }: { value: number; prefix?: string }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 700;
    let raf = 0;

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <span>
      {prefix}
      {display.toLocaleString('en-IN')}
    </span>
  );
}

export function Sales3DBarChart({
  bars,
}: {
  bars: Array<{ label: string; value: number; sublabel?: string }>;
}) {
  const max = Math.max(1, ...bars.map((b) => b.value));

  return (
    <div className="flex h-52 items-end justify-around gap-6 rounded-2xl border border-[#D4AF37]/20 bg-[#14110E] p-6">
      {bars.map((bar, idx) => {
        const heightPct = Math.max(18, Math.round((bar.value / max) * 100));
        return (
          <div key={bar.label} className="flex flex-1 flex-col items-center gap-2 h-full justify-end">
            <span className="text-xs font-bold text-[#D4AF37]">
              Rs {bar.value.toLocaleString('en-IN')}
            </span>
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: `${heightPct}%` }}
              transition={{ duration: 0.7, delay: idx * 0.12, ease: 'easeOut' }}
              className="relative w-14 sm:w-20 rounded-t-xl bg-gradient-to-b from-[#D4AF37] via-[#C9A227] to-[#1E1914] shadow-[8px_0_20px_rgba(212,175,55,0.2)]"
            >
              <div className="absolute -right-2 top-1 bottom-0 w-2 rounded-tr-lg bg-[#8A6D1B]/60 skew-y-[25deg]" />
            </motion.div>
            <div className="text-center">
              <div className="text-xs font-semibold text-[#FFF9ED]">{bar.label}</div>
              {bar.sublabel && <div className="text-[10px] text-[#D6C7AE]">{bar.sublabel}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
