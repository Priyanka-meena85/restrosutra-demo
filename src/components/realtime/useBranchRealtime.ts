'use client';

import { useEffect, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';

export function useBranchRealtime(
  branchId: string | null | undefined,
  onEvent: (type: string, payload?: unknown) => void,
  pollIntervalMs = 10000
) {
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!branchId) return;

    // 1. Built-in SSE stream
    const es = new EventSource(`/api/realtime/stream?branchId=${branchId}`);
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type && msg.type !== 'connected') {
          onEventRef.current(msg.type, msg.data);
        }
      } catch {
        // Ignore heartbeat
      }
    };

    // 2. Supabase Realtime broadcast (if configured for Vercel serverless)
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    let sbChannel: ReturnType<ReturnType<typeof createClient>['channel']> | null = null;
    let sbClient: ReturnType<typeof createClient> | null = null;

    if (sbUrl && sbAnon) {
      sbClient = createClient(sbUrl, sbAnon);
      sbChannel = sbClient
        .channel(`branch:${branchId}`)
        .on('broadcast', { event: '*' }, (msg) => {
          onEventRef.current(msg.event, msg.payload);
        })
        .subscribe();
    }

    // 3. Serverless polling fallback every 10s
    const timer = setInterval(() => {
      onEventRef.current('poll.sync');
    }, pollIntervalMs);

    return () => {
      es.close();
      clearInterval(timer);
      if (sbClient && sbChannel) {
        sbClient.removeChannel(sbChannel);
      }
    };
  }, [branchId, pollIntervalMs]);
}
