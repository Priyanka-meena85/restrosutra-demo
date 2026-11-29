import Link from 'next/link';
import { Navbar } from '@/components/ui/Navbar';

export const metadata = {
  title: 'Privacy Policy | RestoNexa',
  description: 'Privacy Policy for RestoNexa Restaurant OS, QR Ordering, and POS Platform.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#14110E] text-[#FFF9ED]">
      <Navbar title="Privacy Policy" />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6 text-sm leading-relaxed text-[#D6C7AE]">
        <div>
          <h1 className="font-display text-3xl font-bold gold-gradient-text">Privacy Policy</h1>
          <p className="mt-1 text-xs text-[#D4AF37]">Last updated: November 2026 • RestoNexa</p>
        </div>

        <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#FFF9ED]">1. Information We Collect</h2>
          <p>
            When you scan a table QR code, place an order, or register a restaurant on RestoNexa, we collect
            necessary operational data including customer name, phone number (for order updates and loyalty stamps),
            order items, and optional dine-in GPS verification coordinates.
          </p>
        </section>

        <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#FFF9ED]">2. How We Use Information</h2>
          <p>
            Customer details are used strictly to fulfill kitchen orders, issue GST bills, track loyalty stamp
            rewards, and share order status notifications. Restaurant owner and staff credentials are encrypted
            and protected by role-based access control.
          </p>
        </section>

        <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#FFF9ED]">3. Payments &amp; Security</h2>
          <p>
            Online UPI and card payments are processed via PCI-DSS compliant payment gateways (such as Razorpay)
            or direct merchant UPI links. RestoNexa does not store raw card numbers or UPI PINs on its servers.
          </p>
        </section>

        <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#1E1914] p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#FFF9ED]">4. Contact &amp; Data Requests</h2>
          <p>
            For data deletion or privacy inquiries, contact{' '}
            <a href="mailto:hello@restonexa.in" className="text-[#D4AF37] underline">
              hello@restonexa.in
            </a>
            .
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
