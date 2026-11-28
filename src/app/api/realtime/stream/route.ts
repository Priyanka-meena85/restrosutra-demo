import { NextRequest } from 'next/server';
import { realtimeBus, RealtimePayload } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const branchId = req.nextUrl.searchParams.get('branchId');
  const restaurantId = req.nextUrl.searchParams.get('restaurantId');

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (payload: RealtimePayload | { type: string; timestamp: string }) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        } catch {
          // Stream closed
        }
      };

      send({ type: 'connected', timestamp: new Date().toISOString() });

      const handler = (payload: RealtimePayload) => send(payload);

      if (branchId) {
        realtimeBus.on(`branch:${branchId}`, handler);
      }
      if (restaurantId) {
        realtimeBus.on(`restaurant:${restaurantId}`, handler);
      }

      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(': heartbeat\n\n'));
        } catch {
          clearInterval(heartbeat);
        }
      }, 20000);

      req.signal.addEventListener('abort', () => {
        clearInterval(heartbeat);
        if (branchId) realtimeBus.off(`branch:${branchId}`, handler);
        if (restaurantId) realtimeBus.off(`restaurant:${restaurantId}`, handler);
        try {
          controller.close();
        } catch {
          // Ignore
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
