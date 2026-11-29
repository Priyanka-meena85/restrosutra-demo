'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const SPLASH_KEY = 'restonexa_splash_seen';

export function SplashScreen() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SPLASH_KEY)) return;
      sessionStorage.setItem(SPLASH_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }

    const showFrame = requestAnimationFrame(() => setVisible(true));
    const timer = setTimeout(() => setVisible(false), 1500);
    return () => {
      cancelAnimationFrame(showFrame);
      clearTimeout(timer);
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="restonexa-splash"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#14110E] px-6 text-[#FFF9ED]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 42%, rgba(212, 175, 55, 0.16) 0%, rgba(20, 17, 14, 0.96) 55%, #14110E 100%)',
          }}
        >
          {/* Ambient pulsing gold halo */}
          <motion.div
            initial={{ scale: 0.75, opacity: 0 }}
            animate={{ scale: [0.95, 1.08, 1], opacity: [0, 0.55, 0.35] }}
            transition={{ duration: 1.3, ease: 'easeOut' }}
            className="pointer-events-none absolute h-52 w-52 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/5 blur-xl"
          />

          {/* Logo emblem */}
          <motion.div
            initial={{ scale: 0.82, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-3xl border border-[#D4AF37]/60 bg-black shadow-[0_0_45px_rgba(212,175,55,0.35)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.webp"
              alt="RestoNexa"
              width={96}
              height={96}
              className="h-full w-full object-cover"
            />
          </motion.div>

          {/* Brand typography */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5, ease: 'easeOut' }}
            className="mt-5 text-center"
          >
            <div className="font-display text-3xl font-bold tracking-wide gold-gradient-text sm:text-4xl">
              RestoNexa
            </div>
            <div className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.32em] text-[#D6C7AE]">
              Complete Restaurant OS
            </div>
          </motion.div>

          {/* Gold shimmer progress bar */}
          <div className="mt-7 h-0.5 w-36 overflow-hidden rounded-full bg-[#28211A]">
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '0%' }}
              transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
              className="h-full w-full bg-gradient-to-r from-[#C9A227] via-[#FFE29A] to-[#D4AF37]"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
