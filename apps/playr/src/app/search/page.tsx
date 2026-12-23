import type { Metadata } from 'next';
import Link from 'next/link';
import ProductCard from '@/components/bluorng/ProductCard';
import Reveal from '@/components/bluorng/Reveal';
import { products } from '@/lib/bluorng-data';

export const metadata: Metadata = {
  title: 'Search',
  description: 'Search playR performance gear, jerseys and equipment.',
  alternates: { canonical: '/search' },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = '' } = await searchParams;
  const needle = q.trim().toLowerCase();
  const items = needle
    ? products.filter((p) => {
        const hay = `${p.title} ${p.type} ${p.handle} ${p.collections.join(' ')}`.toLowerCase();
        return hay.includes(needle);
      })
    : [];

  return (
    <div className="listing">
      <div className="listing__head">
        <h1 className="listing__title">{needle ? `Search: ${q.trim()}` : 'Search'}</h1>
      </div>
      {!needle && (
        <p style={{ padding: '12px 4px', color: '#757575', fontSize: 13 }}>
          Type a product or collection name in the header search, or open{' '}
          <Link href="/collections/all-products">all products</Link>.
        </p>
      )}
      {needle && items.length === 0 && (
        <p style={{ padding: '40px 4px', color: '#757575', fontSize: 13 }}>
          No products found matching &quot;{q.trim()}&quot;.
        </p>
      )}
      {items.length > 0 && (
        <Reveal stagger className="pgrid" as="div">
          {items.map((p) => (
            <ProductCard key={p.handle} product={p} gallery={true} />
          ))}
        </Reveal>
      )}
    </div>
  );
}
