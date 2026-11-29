/**
 * src/lib/push.ts
 * Web Push notification helper using the web-push library.
 *
 * Required env vars:
 *   VAPID_PUBLIC_KEY   — from npx web-push generate-vapid-keys
 *   VAPID_PRIVATE_KEY  — from npx web-push generate-vapid-keys
 *   VAPID_EMAIL        — mailto:your@email.com
 *
 * If VAPID keys are not set, sendPushNotification is a no-op (safe for dev).
 */

import * as webpush from 'web-push';

let vapidConfigured = false;

function ensureVapid() {
  if (vapidConfigured) return;
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const email = process.env.VAPID_EMAIL ?? 'mailto:admin@restonexa.app';
  if (pub && priv) {
    webpush.setVapidDetails(email, pub, priv);
    vapidConfigured = true;
  }
}

export interface PushPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  url?: string;
}

export async function sendPushNotification(
  subscription: webpush.PushSubscription,
  payload: PushPayload
): Promise<boolean> {
  ensureVapid();
  if (!vapidConfigured) {
    console.warn('[Push] VAPID keys not configured — skipping push.');
    return false;
  }
  try {
    await webpush.sendNotification(subscription, JSON.stringify(payload));
    return true;
  } catch (err: unknown) {
    // 410 Gone = subscription expired/unsubscribed — caller should delete it
    console.error('[Push] Send failed:', err);
    return false;
  }
}

export function getVapidPublicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY ?? null;
}
