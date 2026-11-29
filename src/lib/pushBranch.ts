/**
 * src/lib/pushBranch.ts
 * Utility to send Web Push notifications to all OWNER/BRANCH_MANAGER staff
 * of a given branch who have a saved push subscription.
 */

import { prisma } from '@/lib/prisma';
import { sendPushNotification, PushPayload } from '@/lib/push';
import type webpush from 'web-push';

export async function sendBranchPush(branchId: string, payload: PushPayload): Promise<void> {
  try {
    const staffUsers = await prisma.user.findMany({
      where: {
        branchId,
        isActive: true,
        pushSubscription: { not: null },
        role: { in: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
      },
      select: { id: true, pushSubscription: true },
    });

    for (const user of staffUsers) {
      if (!user.pushSubscription) continue;
      try {
        const sub = JSON.parse(user.pushSubscription) as webpush.PushSubscription;
        const sent = await sendPushNotification(sub, payload);
        if (!sent) {
          // Subscription expired — remove it
          await prisma.user.update({
            where: { id: user.id },
            data: { pushSubscription: null },
          });
        }
      } catch {
        // Malformed JSON — clear it
        await prisma.user.update({
          where: { id: user.id },
          data: { pushSubscription: null },
        });
      }
    }
  } catch (err) {
    console.error('[pushBranch] Error sending push:', err);
  }
}
