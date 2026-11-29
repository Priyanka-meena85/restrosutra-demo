'use client';

import { useEffect } from 'react';
import { SessionProvider } from 'next-auth/react';
import { SplashScreen } from '@/components/SplashScreen';
import { ToastProvider } from '@/components/ui/Toast';
import { PushPrompt } from '@/components/PushPrompt';

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  return (
    <SessionProvider>
      <ToastProvider>
        <SplashScreen />
        <PushPrompt />
        {children}
      </ToastProvider>
    </SessionProvider>
  );
}
