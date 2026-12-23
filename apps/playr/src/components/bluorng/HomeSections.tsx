'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import Reveal from './Reveal';
import { useCart } from './CartContext';

const CDN = 'https://cdn.shopify.com/s/files/1/0679/5939/0427/files/';

const CATS = [
  { title: 'Men', href: '/collections/men', img: CDN + 'main__1_7491b3c2-c569-493b-aa44-84dd351cb2bb.jpg?v=1774444908' },
  { title: 'Women', href: '/collections/women', img: CDN + 'PRSKNLR23-154-1-1.jpg?v=1770793768' },
  { title: 'Top Wear', href: '/collections/topwear', img: CDN + 'main__1_755c1c44-1010-434d-9796-8c0b96501998.jpg?v=1774446124' },
  { title: 'Equipment & Gear', href: '/collections/equipments', img: CDN + 'main_a108cb9d-5a2c-4a8c-8005-0b2ffbc0430e.jpg?v=1771051318' },
];

export function CategoryTiles({ fields = {} }: { fields?: Record<string, string> } = {}) {
  return (
    <section className="panel">
      <div className="panel__head">
        <h2 className="panel__title">{fields['home.category.heading'] || 'Shop by Category'}</h2>
        <Link href={fields['home.category.href'] || '/collections/all-products'} className="pill">
          {fields['home.category.cta'] || 'Discover more'}
        </Link>
      </div>
      <Reveal stagger className="cattiles" as="div">
        {CATS.map((c) => (
          <Link key={c.title} href={c.href} className="cattile">
            <img src={c.img} alt={c.title} loading="lazy" />
            <span className="cattile__label">{c.title}</span>
          </Link>
        ))}
      </Reveal>
    </section>
  );
}

export function JerseyBanner({ fields = {} }: { fields?: Record<string, string> } = {}) {
  return (
    <section className="panel">
      <Reveal className="jbanner" as="div">
        <div className="jbanner__media">
          <img
            src={fields['home.customLab.leftImage'] || (CDN + 'main__1_755c1c44-1010-434d-9796-8c0b96501998.jpg?v=1774446124')}
            alt={fields['home.customLab.leftAlt'] || 'CSK Jersey'}
            loading="lazy"
          />
        </div>
        <div className="jbanner__copy">
          <span className="jbanner__kicker">{fields['home.customLab.badge'] || 'Official Collaboration'}</span>
          <h2 className="jbanner__title">
            {fields['home.customLab.heading'] || 'Official CSK IPL jersey'}
          </h2>
          <p>
            {fields['home.customLab.description'] ||
              'Personalize your gear with your name and number. Experience the same quality as the pros on the field.'}
          </p>
          <Link
            href={fields['home.customLab.href'] || '/products/chennai-super-kings-authentic-match-jersey-ipl-2026-adult-plain-half-sleeve-1'}
            className="pill jbanner__cta"
          >
            {fields['home.customLab.cta'] || 'Customize now'}
          </Link>
        </div>
      </Reveal>
    </section>
  );
}

const PARTNERS = ['Chennai Super Kings', 'Lucknow Super Giants', 'Sunrisers Hyderabad', 'UP Yoddhas', 'Seattle Orcas', 'Rajasthan Royals', 'Bihar Cricket Association'];

export function CollabMarquee({ fields = {} }: { fields?: Record<string, string> } = {}) {
  return (
    <section className="panel marquee-panel">
      <p className="marquee__kicker">{fields['home.collaborations.eyebrow'] || 'Official collaborations'}</p>
      <div className="marquee">
        <div className="marquee__track">
          {PARTNERS.map((p) => (
            <span key={p} className="marquee__item">{p}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

const TIERS = [
  { name: 'Bronze', range: '0 – 499 XP' },
  { name: 'Silver', range: '500 – 1,999 XP' },
  { name: 'Gold', range: '2,000 – 4,999 XP' },
  { name: 'Elite', range: '5,000+ XP' },
];

const XP_CHALLENGES = [
  { title: 'First purchase', desc: 'Complete your first order and unlock the Silver bonus.', xp: '+500 XP' },
  { title: 'Leave a review', desc: 'Write a product review for other players.', xp: '+200 XP' },
  { title: 'Refer a friend', desc: 'Invite a teammate. You both get bonus XP.', xp: '+1,000 XP' },
];

export function XPProgram() {
  return (
    <section className="panel xp">
      <div className="panel__head">
        <div>
          <p className="xp__kicker">NECTAR LOYALTY PROGRAM</p>
          <h2 className="xp__title">Earn NECTAR points on every drop.</h2>
        </div>
        <Link href="/account?tab=rewards" className="pill">Open NECTAR Wallet →</Link>
      </div>

      <Reveal stagger className="xp__tiers" as="div">
        {TIERS.map((t) => (
          <div key={t.name} className="xp__tier">
            <b>{t.name}</b>
            <span className="xp__tier-range">{t.range}</span>
          </div>
        ))}
      </Reveal>

      <Reveal stagger className="xp__cards" as="div">
        {XP_CHALLENGES.map((c) => (
          <Link key={c.title} href="/challenges" className="xp__card">
            <div className="xp__card-body">
              <b>{c.title}</b>
              <p>{c.desc}</p>
            </div>
            <span className="xp__badge">{c.xp}</span>
          </Link>
        ))}
      </Reveal>

      <Link href="/account" className="xp__signin">Sign in to see your XP progress →</Link>
    </section>
  );
}

export function DefyLimits({ fields = {} }: { fields?: Record<string, string> } = {}) {
  return (
    <Reveal className="defy" as="section">
      <img
        src={fields['home.movement.image'] || (CDN + 'homepage_copy_2_copy_0qTEOVK.avif?v=1763957492')}
        alt={fields['home.movement.heading'] || 'playR performance'}
        loading="lazy"
      />
      <div className="defy__overlay">
        <h2>{fields['home.movement.heading'] || 'Kit for match day'}</h2>
        <Link href={fields['home.movement.href'] || '/collections/all-products'} className="defy__cta">
          {fields['home.movement.cta'] || 'Shop the kit'}
        </Link>
      </div>
    </Reveal>
  );
}

export function BrandStory({ fields = {} }: { fields?: Record<string, string> } = {}) {
  return (
    <section className="panel">
      <Reveal className="story" as="div">
        <div className="story__media">
          <img src={fields['home.arena.image'] || '/lookbook/artboard-1.jpg'} alt="playR kit" loading="lazy" />
        </div>
        <div className="story__copy">
          <span className="story__kicker">{fields['home.arena.badge'] || 'Our story'}</span>
          <h2>{fields['home.arena.heading'] || 'From the pitch to the street'}</h2>
          <p>
            {fields['home.arena.description'] ||
              'playR launched in November 2021 as the clothing partner for Bihar Cricket Association, then as merchandise partner for Chennai Super Kings and Rajasthan Royals.'}
          </p>
          <Link href={fields['home.arena.href'] || '/about'} className="pill pill--ghost">
            {fields['home.arena.cta'] || 'Our story'}
          </Link>
        </div>
      </Reveal>
    </section>
  );
}

export function Newsletter() {
  const cart = useCart();
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      cart.showToast('Enter a valid email address');
      return;
    }
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error('subscribe failed');
      setDone(true);
      cart.showToast('You are on the list');
    } catch {
      cart.showToast('Could not subscribe. Try again.');
    }
  };

  return (
    <section className="panel nl">
      <div className="nl__copy">
        <h3>playR notes</h3>
        <p>New kit, team drops, and restocks. One email when there is something to wear.</p>
      </div>
      {done ? (
        <p className="nl__done">You are on the list</p>
      ) : (
        <form className="nl__form" onSubmit={submit}>
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-label="Email address"
          />
          <button type="submit" className="pill">Subscribe</button>
        </form>
      )}
    </section>
  );
}
