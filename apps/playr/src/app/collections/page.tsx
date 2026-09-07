import Link from 'next/link';
import type { Metadata } from 'next';
import Reveal from '@/components/bluorng/Reveal';
import { collections, getCollectionProducts } from '@/lib/bluorng-data';

export const metadata: Metadata = {
  title: 'Collections',
  description: 'Explore playR products grouped by category',
  alternates: { canonical: '/collections' },
};

const CATEGORIES = [
  {
    title: 'Apparel',
    description: 'Performance tops, jerseys, bottomwear, polos and activewear',
    handles: ['new-in', 'topwear', 'bottomwear', 'jersey', 't-shirt', 'polos', 'swimming', 'suit'],
  },
  {
    title: 'Equipment & Gear',
    description: 'Tournament-grade paddles, cricket gear, and strength training equipment',
    handles: ['equipments', 'pickleball', 'cricket', 'training', 'gym'],
  },
  {
    title: 'Accessories',
    description: 'Caps, headwear, socks, and athletic accessories',
    handles: ['accessories', 'headwear', 'sock'],
  },
  {
    title: 'Gender Categories',
    description: 'Browse collections curated for Men, Women, and Kids',
    handles: ['men', 'women', 'kids'],
  },
  {
    title: 'Official Brands & Teams',
    description: 'Official merchandise for CSK, SRH, LSG, UP Yoddhas & Seattle Orcas',
    handles: ['csk', 'lsg', 'srh', 'up-yoddhas', 'seattle-orcas', 'ipl', 'shopify'],
  },
];

export default function CollectionsIndex() {
  return (
    <div className="listing" style={{ paddingBottom: 60 }}>
      <div className="listing__head">
        <h1 className="listing__title">All Collections</h1>
        <p style={{ color: 'var(--muted)', marginTop: 8 }}>Explore playR products grouped by category</p>
      </div>

      {CATEGORIES.map((cat) => (
        <section key={cat.title} style={{ marginTop: 40, marginBottom: 30 }}>
          <div style={{ marginBottom: 20, borderBottom: '1px solid var(--line)', paddingBottom: 12 }}>
            <h2 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.01em' }}>{cat.title}</h2>
            <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>{cat.description}</p>
          </div>
          <Reveal stagger className="pgrid" as="div">
            {cat.handles.map((handle) => {
              const col = collections[handle];
              if (!col) return null;
              const items = getCollectionProducts(handle);
              if (items.length === 0) return null;
              const previewImg = items[0]?.images?.[0] || 'https://cdn.shopify.com/s/files/1/0679/5939/0427/files/PST-133-COM-46.jpg';
              return (
                <Link key={handle} href={`/collections/${handle}`} className="card">
                  <div className="card__media">
                    <img src={previewImg} alt={col.title} loading="lazy" className="active" />
                  </div>
                  <div className="card__info">
                    <div>
                      <h3 className="card__title">{col.title}</h3>
                      <div className="card__price">{items.length} products</div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </Reveal>
        </section>
      ))}
    </div>
  );
}
