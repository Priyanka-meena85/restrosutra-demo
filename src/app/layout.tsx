import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
  title: 'RestroSutra — Complete Restaurant OS',
  description: 'Ek QR Se Pura Restaurant Chalega, Ek Login Se Saari Branches',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full bg-[#120E0C] text-[#FBF5EC] font-sans selection:bg-[#E87A24]/30 selection:text-[#FBF5EC]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
