import { EventEmitter } from 'events';
import { createClient } from '@supabase/supabase-js';

export type RealtimeEventType =
  | 'order.created'
  | 'order.updated'
  | 'waiter.called'
  | 'waiter.acknowledged'
  | 'payment.captured'
  | 'stock.alert'
  | 'reservation.created'
  | 'reservation.updated';

export interface RealtimePayload {
  type: RealtimeEventType;
  branchId: string;
  restaurantId?: string;
  data: Record<string, unknown>;
  timestamp: string;
}

const globalForBus = globalThis as unknown as {
  restroSutraBus: EventEmitter | undefined;
};

export const realtimeBus: EventEmitter =
  globalForBus.restroSutraBus ?? new EventEmitter();

if (process.env.NODE_ENV !== 'production') {
  globalForBus.restroSutraBus = realtimeBus;
}

realtimeBus.setMaxListeners(100);

/**
 * Broadcasts an event to in-memory SSE listeners AND Supabase Realtime (if configured).
 */
export async function emitRealtimeEvent(
  event: Omit<RealtimePayload, 'timestamp'>
): Promise<void> {
  const payload: RealtimePayload = {
    ...event,
    timestamp: new Date().toISOString(),
  };

  realtimeBus.emit(`branch:${event.branchId}`, payload);
  if (event.restaurantId) {
    realtimeBus.emit(`restaurant:${event.restaurantId}`, payload);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const channel = supabase.channel(`branch:${event.branchId}`);
      await channel.send({
        type: 'broadcast',
        event: event.type,
        payload,
      });
    } catch (err) {
      console.error('Supabase Realtime broadcast error:', err);
    }
  }
}
