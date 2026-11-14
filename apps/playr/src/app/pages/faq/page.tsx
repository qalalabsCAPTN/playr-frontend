'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRemotePlayrField } from '@/components/content/useRemotePlayrField';

const faqs = [
  {
    category: 'Orders & Shipping',
    items: [
      {
        q: 'How long does delivery take?',
        a: 'Standard delivery takes 4–7 business days across India. Express delivery (1–2 business days) is available for select pin codes.',
      },
      {
        q: 'Can I track my order?',
        a: 'Yes. Once shipped, you receive a tracking link via SMS and email. You can also track from Account → Orders.',
      },
      {
        q: 'Do you ship internationally?',
        a: 'Currently we ship within India. International shipping is coming soon.',
      },
      {
        q: 'What are the shipping charges?',
        a: 'Free shipping on orders above ₹999. A flat ₹79 fee applies below that.',
      },
    ],
  },
  {
    category: 'Returns & Exchanges',
    items: [
      {
        q: 'What is the return window?',
        a: '15-day return window from delivery. Items must be unwashed, unworn, and tagged.',
      },
      {
        q: 'How do I initiate a return?',
        a: 'Go to Account → Returns, select the item, and submit a claim.',
      },
      {
        q: 'How long does the refund take?',
        a: 'After verification, refunds process within 5–7 business days to the original payment method.',
      },
      {
        q: 'Can I exchange for a different size?',
        a: 'Yes. Size exchanges are free subject to stock.',
      },
    ],
  },
  {
    category: 'Rewards & Wallet',
    items: [
      {
        q: 'How do I earn XP?',
        a: 'Shop, complete challenges, and refer friends. Points sync from your NECTAR account.',
      },
      {
        q: 'How do I redeem rewards?',
        a: 'Open Account → Rewards, unlock a coupon, then apply it at checkout.',
      },
    ],
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      className="acct-list__row"
      style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 0, cursor: 'pointer' }}
      onClick={() => setOpen(!open)}
    >
      <div>
        <div className="acct-list__title">{q}</div>
        {open && (
          <p className="acct-stat__sub" style={{ marginTop: 8 }}>
            {a}
          </p>
        )}
      </div>
      <span className="acct-panel__hint">{open ? '−' : '+'}</span>
    </button>
  );
}

export default function FaqPage() {
  const heading = useRemotePlayrField('faq.hero.heading');
  return (
    <main className="page" style={{ paddingBottom: 48 }}>
      <section className="page-hero" style={{ padding: 32 }}>
        <span className="page-hero__kicker">Support</span>
        <h1>{heading}</h1>
        <p>
          Answers to common questions.{' '}
          <Link href="/account/support">Contact support</Link> if you need more help.
        </p>
      </section>

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {faqs.map((section) => (
          <section key={section.category} className="acct-panel">
            <div className="acct-panel__head">
              <h2 className="acct-panel__title">{section.category}</h2>
            </div>
            {section.items.map((item) => (
              <FaqItem key={item.q} q={item.q} a={item.a} />
            ))}
          </section>
        ))}

        <section className="acct-panel" style={{ textAlign: 'center' }}>
          <h2 className="acct-panel__title">Still need help?</h2>
          <p className="acct-panel__hint" style={{ marginBottom: 16 }}>
            Support is available Mon–Sat, 10 AM – 6 PM IST.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/account/support" className="pill">
              Contact us
            </Link>
            <Link href="/account/tracking" className="pill pill--ghost">
              Track my order
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
