'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import Reveal from './Reveal';
import { useCart } from './CartContext';

const CDN = 'https://cdn.shopify.com/s/files/1/0679/5939/0427/files/';

const CATS = [
  { title: 'Top Wear', href: '/collections/topwear', img: CDN + 'main__1_7491b3c2-c569-493b-aa44-84dd351cb2bb.jpg?v=1774444908' },
  { title: 'Bottom Wear', href: '/collections/bottomwear', img: CDN + 'PRSKNLR23-154-1-1.jpg?v=1770793768' },
  { title: 'Accessories', href: '/collections/accessories', img: CDN + 'Artboard1_db8669c2-f8f1-4854-99a3-3b6342fbe6d7.jpg?v=1782909214' },
  { title: 'Equipment', href: '/collections/equipments', img: CDN + 'main_a108cb9d-5a2c-4a8c-8005-0b2ffbc0430e.jpg?v=1771051318' },
];

export function CategoryTiles() {
  return (
    <section className="panel">
      <div className="panel__head">
        <h2 className="panel__title">Shop by Category</h2>
        <Link href="/collections/all-products" className="pill">Discover more</Link>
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

export function JerseyBanner() {
  return (
    <section className="panel">
      <Reveal className="jbanner" as="div">
        <div className="jbanner__media">
          <img src={CDN + 'main__1_755c1c44-1010-434d-9796-8c0b96501998.jpg?v=1774446124'} alt="CSK Jersey" loading="lazy" />
        </div>
        <div className="jbanner__copy">
          <span className="jbanner__kicker">Official Collaboration</span>
          <h2 className="jbanner__title">
            Official CSK <em>IPL Jersey</em>
          </h2>
          <p>
            Personalize your gear with your name and number. Experience the same quality as the
            pros on the field.
          </p>
          <Link href="/products/chennai-super-kings-authentic-match-jersey-ipl-2026-adult-plain-half-sleeve-1" className="pill jbanner__cta">
            Customize now
          </Link>
        </div>
      </Reveal>
    </section>
  );
}

const PARTNERS = ['Chennai Super Kings', 'Lucknow Super Giants', 'Sunrisers Hyderabad', 'UP Yoddhas', 'Seattle Orcas', 'Rajasthan Royals', 'Bihar Cricket Association'];

export function CollabMarquee() {
  const row = [...PARTNERS, ...PARTNERS];
  return (
    <section className="panel marquee-panel">
      <p className="marquee__kicker">Official Collaborations</p>
      <div className="marquee">
        <div className="marquee__track">
          {row.map((p, i) => (
            <span key={`${p}-${i}`} className="marquee__item">{p}<i>✦</i></span>
          ))}
        </div>
      </div>
    </section>
  );
}

const TIERS = [
  { icon: '🥉', name: 'Bronze', range: '0 – 499 XP' },
  { icon: '🥈', name: 'Silver', range: '500 – 1,999 XP' },
  { icon: '🥇', name: 'Gold', range: '2,000 – 4,999 XP' },
  { icon: '💎', name: 'Elite', range: '5,000+ XP' },
];

const XP_CHALLENGES = [
  { icon: '🛍', title: 'First Purchase', desc: 'Complete your first order and unlock Silver status bonus XP.', xp: '+500 XP' },
  { icon: '⭐', title: 'Leave a Review', desc: 'Write an honest product review and help the community.', xp: '+200 XP' },
  { icon: '🤝', title: 'Refer a Friend', desc: 'Invite a teammate — you both unlock bonus XP.', xp: '+1,000 XP' },
];

export function XPProgram() {
  return (
    <section className="panel xp">
      <div className="panel__head">
        <div>
          <p className="xp__kicker">playR XP Program</p>
          <h2 className="xp__title">Play. Earn. <span>Dominate.</span></h2>
        </div>
        <Link href="/challenges" className="pill">All Challenges →</Link>
      </div>

      <Reveal stagger className="xp__tiers" as="div">
        {TIERS.map((t) => (
          <div key={t.name} className="xp__tier">
            <span className="xp__tier-icon">{t.icon}</span>
            <b>{t.name}</b>
            <span className="xp__tier-range">{t.range}</span>
          </div>
        ))}
      </Reveal>

      <Reveal stagger className="xp__cards" as="div">
        {XP_CHALLENGES.map((c) => (
          <Link key={c.title} href="/challenges" className="xp__card">
            <span className="xp__card-icon">{c.icon}</span>
            <div className="xp__card-body">
              <b>{c.title}</b>
              <p>{c.desc}</p>
            </div>
            <span className="xp__badge">⚡ {c.xp}</span>
          </Link>
        ))}
      </Reveal>

      <Link href="/account" className="xp__signin">Sign in to see your XP progress →</Link>
    </section>
  );
}

export function DefyLimits() {
  return (
    <Reveal className="defy" as="section">
      <img src={CDN + 'homepage_copy_2_copy_0qTEOVK.avif?v=1763957492'} alt="playR performance" loading="lazy" />
      <div className="defy__overlay">
        <h2>Defy Limits</h2>
        <Link href="/collections/all-products" className="defy__cta">Discover the Tech</Link>
      </div>
    </Reveal>
  );
}

export function BrandStory() {
  return (
    <section className="panel">
      <Reveal className="story" as="div">
        <div className="story__media">
          <img src="/lookbook/artboard-1.jpg" alt="playR brand story" loading="lazy" />
          <span className="story__play">▶</span>
        </div>
        <div className="story__copy">
          <span className="story__kicker">Our Story</span>
          <h2>From the Pitch to the Streets.</h2>
          <p>
            Born from a passion for sports and engineered with cutting-edge fabric technology.
            playR is the bridge between elite athletic performance and everyday lifestyle.
          </p>
          <Link href="/about" className="pill pill--ghost">Our Heritage</Link>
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
      cart.showToast('Welcome to the movement of champions');
    } catch {
      cart.showToast('Could not subscribe. Try again.');
    }
  };

  return (
    <section className="panel nl">
      <div className="nl__copy">
        <h3>play<i>R</i></h3>
        <p>Engineered for elite performance. Designed for everyday greatness. Join the movement of champions.</p>
      </div>
      {done ? (
        <p className="nl__done">You&apos;re in. Watch your inbox for the next drop.</p>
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
