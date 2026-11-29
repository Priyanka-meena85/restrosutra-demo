import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Premium full‑screen splash screen.
 * - Black background (theme colour #14110E).
 * - Shows the app logo (gold) with a subtle scale‑fade animation.
 * - After ~2 seconds fades out revealing the page content.
 * - Fully responsive – works on mobile browsers as a native‑like launch.
 */
export default function SplashScreen() {
  const [show, setShow] = useState(true);

  // Hide splash after a short timeout (adjustable).
  useEffect(() => {
    const timer = setTimeout(() => setShow(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14110E]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.6 } }}
        >
          {/* Gold logo – replace with actual SVG or image if available */}
          <motion.div
            className="text-5xl font-display text-[#D4AF37]"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1, transition: { duration: 0.8 } }}
            exit={{ scale: 0.8, opacity: 0, transition: { duration: 0.4 } }}
          >
            RestoNexa
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
