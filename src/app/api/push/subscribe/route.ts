import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getVapidPublicKey } from '@/lib/push';

/**
 * GET /api/push/subscribe
 * Returns the VAPID public key (needed by client to subscribe).
 */
export async function GET() {
  const key = getVapidPublicKey();
  if (!key) {
    return NextResponse.json(
      { error: 'Push notifications not configured on this server.' },
      { status: 503 }
    );
  }
  return NextResponse.json({ vapidPublicKey: key });
}

/**
 * POST /api/push/subscribe
 * Saves a push subscription for the authenticated user.
 * Body: { subscription: PushSubscriptionJSON }
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { subscription } = body as { subscription: { endpoint: string; keys: { p256dh: string; auth: string } } };

  if (!subscription?.endpoint) {
    return NextResponse.json({ error: 'Invalid subscription object' }, { status: 400 });
  }

  // Store/upsert the subscription on the User record (uses the pushSubscription JSON field)
  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      // Store as a JSON string — no schema change needed; we use a plain string field
      pushSubscription: JSON.stringify(subscription),
    },
  });

  return NextResponse.json({ ok: true });
}

/**
 * DELETE /api/push/subscribe
 * Removes the push subscription for the authenticated user.
 */
export async function DELETE() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: { pushSubscription: null },
  });

  return NextResponse.json({ ok: true });
}
