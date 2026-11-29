import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';
import { Analytics } from '@/components/Analytics';

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:4567';

export const viewport: Viewport = {
  themeColor: '#14110E',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: 'RestoNexa — Complete Restaurant OS',
  description: 'Ek QR Se Pura Restaurant Chalega, Ek Sutra Se Saari Branches. 0% Commission QR Ordering, Kitchen Display (KDS) & Multi-Branch POS.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'RestoNexa',
  },
  icons: {
    icon: '/logo.webp',
    apple: '/logo.jpg',
  },
  openGraph: {
    title: 'RestoNexa — Complete Restaurant OS',
    description: 'Ek QR Se Pura Restaurant Chalega, Ek Sutra Se Saari Branches. Paper chit band, leakage band, 0% commission.',
    url: appUrl,
    siteName: 'RestoNexa',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: '/logo.jpg',
        width: 1024,
        height: 1024,
        alt: 'RestoNexa — Complete Restaurant OS',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'RestoNexa — Complete Restaurant OS',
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
    <html lang="en" className="h-full bg-[#14110E] antialiased">
      <body className="min-h-full bg-[#14110E] text-[#FFF9ED] font-sans selection:bg-[#D4AF37]/30 selection:text-[#FFF9ED]">
        <Analytics />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
