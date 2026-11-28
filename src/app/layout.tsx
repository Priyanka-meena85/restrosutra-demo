import type { Metadata } from 'next';
import { Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-serif',
  weight: ['500', '600', '700'],
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'QRSeva — Complete Restaurant OS',
  description: 'Ek QR Se Pura Restaurant Chalega, Ek Login Se Saari Branches',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${playfair.variable} ${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#120E0C] text-[#FBF5EC] font-sans selection:bg-[#E87A24]/30 selection:text-[#FBF5EC]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
