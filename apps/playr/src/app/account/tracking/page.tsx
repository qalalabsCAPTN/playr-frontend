'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function TrackingDashboard() {
  const router = useRouter();
  const [orderId, setOrderId] = useState('');
  const [email, setEmail] = useState('');

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (orderId) {
      router.push(`/account/tracking/${orderId}`);
    }
  };

  return (
    <main className="page">
      <section className="page-hero" style={{ padding: 32 }}>
        <span className="page-hero__kicker">Orders</span>
        <h1>Track your shipment</h1>
        <p>Enter your order ID to see live delivery status.</p>
      </section>

      <section className="acct-panel" style={{ maxWidth: 560, margin: '0 auto 48px' }}>
        <form className="lmodal__form" onSubmit={handleTrack}>
          <input
            type="text"
            required
            placeholder="Order ID"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
          />
          <input
            type="email"
            placeholder="Email (optional)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit" className="lmodal__submit">
            Track package
          </button>
        </form>
        <p className="lmodal__foot" style={{ marginTop: 16 }}>
          <Link href="/account?tab=orders">View order history</Link>
        </p>
      </section>
    </main>
  );
}
