'use client';

import Link from 'next/link';

const offers = [
  {
    title: '3 training tees at ₹749',
    detail: 'Any color, any size',
    href: '/collections/topwear',
    image: 'https://cdn.shopify.com/s/files/1/0679/5939/0427/files/Artboard6.png?v=1782909214',
  },
  {
    title: 'Pickleball essential, 20% off',
    detail: 'Paddles and court gear',
    href: '/collections/paddle',
    image: 'https://cdn.shopify.com/s/files/1/0679/5939/0427/files/Artboard33.png?v=1782909509',
  },
  {
    title: '3 court polos at ₹1,799',
    detail: 'Court polo',
    href: '/collections/topwear',
    image: 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Paris and Milan jacket, 30% off',
    detail: 'Outerwear',
    href: '/collections/topwear',
    image: 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Run shorts, 38% off',
    detail: 'Bottomwear',
    href: '/collections/bottomwear',
    image: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Astor tracksuit, 40% off',
    detail: 'Tracksuit',
    href: '/collections/suit',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Crew tracksuit, 42% off',
    detail: 'Tracksuit',
    href: '/collections/suit',
    image: 'https://images.unsplash.com/photo-1483721061986-fc1a69b04a95?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'Earn points',
    detail: 'Challenges and referrals',
    href: '/earn-points',
    image: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=80',
  },
  {
    title: 'End of season sale',
    detail: 'Up to 50% off',
    href: '/collections/all-products',
    image: 'https://cdn.shopify.com/s/files/1/0679/5939/0427/files/Artboard6.png?v=1782909214',
  },
];

export default function ClubOffersPage() {
  return (
    <main className="page" style={{ paddingBottom: 48 }}>
      <section className="page-hero">
        <span className="page-hero__kicker">Offers</span>
        <h1>Current offers</h1>
        <p>Prices and discounts as listed. Open a card to shop that collection.</p>
      </section>

      <section className="pgrid3">
        {offers.map((offer) => (
          <Link key={offer.title} href={offer.href} className="infocard" style={{ padding: 0, overflow: 'hidden', gap: 0 }}>
            <img
              src={offer.image}
              alt=""
              style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', display: 'block' }}
            />
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <h3>{offer.title}</h3>
              <p>{offer.detail}</p>
            </div>
          </Link>
        ))}
      </section>
    </main>
  );
}
