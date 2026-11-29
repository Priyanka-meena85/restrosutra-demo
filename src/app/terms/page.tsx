import Link from 'next/link';
import { Navbar } from '@/components/ui/Navbar';

export const metadata = {
  title: 'Terms of Service | RestoNexa',
  description: 'Terms of Service for RestoNexa Restaurant OS, QR Ordering, and POS Platform.',
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-[#14110E] text-[#FFF9ED]">
      <Navbar title="Terms of Service" />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6 text-sm leading-relaxed text-[#D6C7AE]">
        <div>
          <h1 className="font-display text-3xl font-bold gold-gradient-text">Terms of Service</h1>
          <p className="mt-1 text-xs text-[#D4AF37]">Last updated: November 2026 • RestoNexa</p>
        </div>

        <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#FFF9ED]">1. Platform Usage</h2>
          <p>
            RestoNexa provides software tools for restaurant QR ordering, Kitchen Display Systems (KDS), billing,
            inventory alerts, and customer loyalty management. Restaurants are responsible for the accuracy of their
            menu prices, GST numbers, and food fulfillment.
          </p>
        </section>

        <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#FFF9ED]">2. Payments &amp; Refunds</h2>
          <p>
            All customer food payments settle directly to the respective restaurant&apos;s configured UPI or Razorpay
            merchant account. Refunds or order cancellations are governed by the respective restaurant&apos;s policy.
          </p>
        </section>

        <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#FFF9ED]">3. Account Responsibility</h2>
          <p>
            Restaurant owners must keep their login credentials, staff accounts, and API keys secure. Any misuse
            or unauthorized automation may result in account suspension.
          </p>
        </section>

        <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#FFF9ED]">4. Governing Law</h2>
          <p>
            These terms are governed by the laws of India, with jurisdiction in Bengaluru, Karnataka.
          </p>
        </section>

        <div className="pt-2">
          <Link href="/" className="text-xs font-semibold text-[#D4AF37] hover:underline">
            ← Back to RestoNexa Home
          </Link>
        </div>
      </main>
    </div>
  );
}
