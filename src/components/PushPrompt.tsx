'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff, X } from 'lucide-react';
import { useSession } from 'next-auth/react';

/**
 * PushPrompt
 * Floating card that asks staff / managers to enable push notifications.
 * Appears only once per browser (session flag) and only for logged-in users.
 * Subscribes via /api/push/subscribe using the VAPID public key.
 */

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(new ArrayBuffer(rawData.length));
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function PushPrompt() {
  const { data: session } = useSession();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    // Only show if logged in and push API is available
    if (!session?.user) return;
    if (typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;

    // Don't show if already dismissed or subscribed this session
    const dismissed = sessionStorage.getItem('push-prompt-dismissed');
    if (dismissed) return;

    // Check if already subscribed
    navigator.serviceWorker.ready.then((reg) => {
      reg.pushManager.getSubscription().then((sub) => {
        if (sub) {
          setSubscribed(true);
        } else {
          // Show prompt after 5 seconds
          const timer = setTimeout(() => setShow(true), 5000);
          return () => clearTimeout(timer);
        }
      });
    });
  }, [session]);

  async function handleEnable() {
    setLoading(true);
    try {
      // Get VAPID public key
      const keyRes = await fetch('/api/push/subscribe');
      if (!keyRes.ok) {
        console.warn('[PushPrompt] Server push not configured.');
        setShow(false);
        return;
      }
      const { vapidPublicKey } = await keyRes.json();

      // Request notification permission
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setShow(false);
        sessionStorage.setItem('push-prompt-dismissed', '1');
        return;
      }

      // Subscribe
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });

      // Send subscription to server
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });

      setSubscribed(true);
      setShow(false);
    } catch (err) {
      console.error('[PushPrompt] Error subscribing:', err);
      setShow(false);
    } finally {
      setLoading(false);
    }
  }

  function handleDismiss() {
    setShow(false);
    sessionStorage.setItem('push-prompt-dismissed', '1');
  }

  if (!show || subscribed) return null;

  return (
    <div
      className="fixed bottom-20 right-4 z-50 max-w-xs w-full rounded-2xl shadow-2xl border border-[#D4AF37]/30 overflow-hidden"
      style={{ background: '#1E1914' }}
    >
      {/* Gold top bar */}
      <div className="h-1 w-full" style={{ background: '#D4AF37' }} />

      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ background: '#D4AF37' }}
            >
              <Bell size={18} style={{ color: '#14110E' }} />
            </div>
            <div>
              <p className="font-semibold text-sm" style={{ color: '#D4AF37' }}>
                Stay in the loop
              </p>
              <p className="text-xs" style={{ color: '#D6C7AE' }}>
                Get instant order alerts
              </p>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            className="p-1 rounded-lg transition-colors hover:bg-white/10"
            aria-label="Dismiss"
          >
            <X size={16} style={{ color: '#D6C7AE' }} />
          </button>
        </div>

        {/* Body */}
        <p className="mt-3 text-xs leading-relaxed" style={{ color: '#D6C7AE' }}>
          Enable push notifications to get alerted when new orders arrive, tables need attention,
          or reservations are confirmed — even when RestoNexa is in the background.
        </p>

        {/* Actions */}
        <div className="mt-4 flex gap-2">
          <button
            onClick={handleEnable}
            disabled={loading}
            className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition-all active:scale-95 disabled:opacity-60"
            style={{ background: '#D4AF37', color: '#14110E' }}
          >
            {loading ? 'Enabling…' : 'Enable Notifications'}
          </button>
          <button
            onClick={handleDismiss}
            className="py-2 px-3 rounded-xl text-xs font-medium transition-colors hover:bg-white/10"
            style={{ color: '#D6C7AE', border: '1px solid #28211A' }}
          >
            <BellOff size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
