import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
  title: 'RestroSutra — Complete Restaurant OS',
  description: 'Ek QR Se Pura Restaurant Chalega, Ek Login Se Saari Branches',
  icons: {
    icon: '/logo.jpg',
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
