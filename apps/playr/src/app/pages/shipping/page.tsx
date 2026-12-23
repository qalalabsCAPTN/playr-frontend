import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Shipping policy',
  description: 'playR shipping charges, free-shipping threshold and delivery windows.',
  alternates: { canonical: '/pages/shipping' },
};

export default function ShippingPage() {
  return (
    <div className="listing" style={{ maxWidth: 720, margin: '0 auto', padding: '48px 24px 80px' }}>
      <h1 className="listing__title">Shipping policy</h1>
      <div style={{ color: 'var(--muted)', fontSize: 14, lineHeight: 1.7, marginTop: 24 }}>
        <p>Domestic (India): ₹200. Free when merchandise MRP after discount is above ₹999.</p>
        <p>Orders of ₹999 still pay shipping. ₹1000 and above ship free within India.</p>
        <p>International: ₹1499 flat. GST is included in MRP and is not added on top.</p>
        <p>Standard delivery is 4–7 business days across India.</p>
        <p style={{ marginTop: 24 }}>
          See also <Link href="/pages/faq">FAQ</Link> and <Link href="/pages/returns">returns</Link>.
        </p>
      </div>
    </div>
  );
}
