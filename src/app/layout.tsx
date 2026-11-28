import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:4567';

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: 'Restro Sutra — Ek Sutra, Pura Restaurant.',
  description: 'Ek QR Se Pura Restaurant Chalega, Ek Sutra Se Saari Branches. 0% Commission QR Ordering, Kitchen Display (KDS) & Multi-Branch POS.',
  icons: {
    icon: '/logo.jpg',
    apple: '/logo.jpg',
  },
  openGraph: {
    title: 'Restro Sutra — Ek Sutra, Pura Restaurant.',
    description: 'Ek QR Se Pura Restaurant Chalega, Ek Sutra Se Saari Branches. Paper chit band, leakage band, 0% commission.',
    url: appUrl,
    siteName: 'Restro Sutra',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: '/logo.jpg',
        width: 1024,
        height: 1024,
        alt: 'Restro Sutra — Ek Sutra, Pura Restaurant.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Restro Sutra — Ek Sutra, Pura Restaurant.',
    description: 'Ek QR Se Pura Restaurant Chalega, Ek Sutra Se Saari Branches.',
    images: ['/logo.jpg'],
  },
  verification: {
    ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
      ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
      : {}),
    ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { other: { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } }
      : {}),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#070605] text-[#FAF4E8] font-sans selection:bg-[#D9A441]/30 selection:text-[#FAF4E8]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
