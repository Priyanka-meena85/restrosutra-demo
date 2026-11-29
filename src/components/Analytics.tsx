'use client';

import Script from 'next/script';

const GA_ID = process.env.NEXT_PUBLIC_GA4_ID;

/**
 * Lightweight GA4 component — only renders when NEXT_PUBLIC_GA4_ID is set.
 * Tracks page views automatically via Next.js App Router.
 */
export function Analytics() {
  if (!GA_ID) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_ID}', {
            page_path: window.location.pathname,
            anonymize_ip: true
          });
        `}
      </Script>
    </>
  );
}

/** Fire a custom GA4 event from anywhere in the app */
export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
) {
  if (typeof window === 'undefined') return;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  if (typeof w.gtag !== 'function') return;
  w.gtag('event', eventName, params);
}
