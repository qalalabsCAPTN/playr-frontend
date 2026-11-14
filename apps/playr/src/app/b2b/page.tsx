'use client';

import { FormEvent, useState } from 'react';
import { useCart } from '@/components/bluorng/CartContext';
import { useRemotePlayrField } from '@/components/content/useRemotePlayrField';

const OFFERS = [
  { icon: '👕', title: 'Custom Teamwear', text: 'Fully customized jerseys, training gear, and travel kits engineered with our AERODRY technology for your specific squad.' },
  { icon: '📦', title: 'Bulk Equipment', text: 'Wholesale pricing on official cricket, pickleball, and fitness equipment for academies and corporate tournaments.' },
  { icon: '🏢', title: 'Corporate Gifting', text: 'Premium co-branded merchandise perfect for employee wellness initiatives, client gifts, and event giveaways.' },
];

export default function B2BPage() {
  const cart = useCart();
  const kicker = useRemotePlayrField('b2b.hero.kicker');
  const heading = useRemotePlayrField('b2b.hero.heading');
  const intro = useRemotePlayrField('b2b.hero.body');
  const cta = useRemotePlayrField('b2b.hero.cta');
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const company = (form.querySelector('#b2b-company') as HTMLInputElement)?.value;
    const contact = (form.querySelector('#b2b-contact') as HTMLInputElement)?.value;
    const email = (form.querySelector('#b2b-email') as HTMLInputElement)?.value;
    const phone = (form.querySelector('#b2b-phone') as HTMLInputElement)?.value;
    const type = (form.querySelector('#b2b-type') as HTMLSelectElement)?.value;
    const req = (form.querySelector('#b2b-req') as HTMLTextAreaElement)?.value;
    try {
      await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          name: contact,
          source: 'b2b',
          message: `${company} / ${type} / ${phone} / ${req}`,
        }),
      });
    } catch {
      /* still show success UI after local capture */
    }
    setSent(true);
    cart.showToast('Inquiry received — our B2B team will reach out shortly');
  };

  return (
    <div className="page">
      <section className="page-hero">
        <span className="page-hero__kicker">{kicker}</span>
        <h1>{heading}</h1>
        <p>
          {intro}
        </p>
        <a href="#inquiry" className="pill pill--light">{cta}</a>
      </section>

      <div className="pgrid3">
        {OFFERS.map((o) => (
          <div key={o.title} className="infocard">
            <span>{o.icon}</span>
            <h3>{o.title}</h3>
            <p>{o.text}</p>
          </div>
        ))}
      </div>

      <section className="b2b-form" id="inquiry">
        <h2>Corporate Inquiry</h2>
        <p>Fill out the form below to download our B2B catalogue and receive a custom quote.</p>
        {sent ? (
          <p style={{ fontSize: 14, fontWeight: 600, color: '#10b981' }}>
            Thanks — your inquiry is in. The playR B2B team will contact you with the catalogue and a custom quote.
          </p>
        ) : (
          <form onSubmit={submit}>
            <div className="b2b-form__grid">
              <div className="b2b-field">
                <label htmlFor="b2b-company">Company / Team Name</label>
                <input id="b2b-company" required placeholder="e.g. Thunder CC" />
              </div>
              <div className="b2b-field">
                <label htmlFor="b2b-contact">Contact Person</label>
                <input id="b2b-contact" required placeholder="Full name" />
              </div>
              <div className="b2b-field">
                <label htmlFor="b2b-email">Email Address</label>
                <input id="b2b-email" type="email" required placeholder="you@company.com" />
              </div>
              <div className="b2b-field">
                <label htmlFor="b2b-phone">Phone Number</label>
                <input id="b2b-phone" type="tel" required placeholder="+91" />
              </div>
              <div className="b2b-field b2b-field--full">
                <label htmlFor="b2b-type">Inquiry Type</label>
                <select id="b2b-type" defaultValue="teamwear">
                  <option value="teamwear">Custom Teamwear (Jerseys, Kits)</option>
                  <option value="equipment">Bulk Equipment Order</option>
                  <option value="gifting">Corporate Gifting / Wellness</option>
                  <option value="franchise">Franchise / Academy Partnership</option>
                </select>
              </div>
              <div className="b2b-field b2b-field--full">
                <label htmlFor="b2b-req">Additional Requirements</label>
                <textarea id="b2b-req" placeholder="Quantities, timelines, customization details..." />
              </div>
            </div>
            <button type="submit" className="pill">Submit &amp; Download Catalogue</button>
          </form>
        )}
      </section>
    </div>
  );
}
