'use client';

import { useState } from 'react';
import ProductCard from './ProductCard';
import Reveal from './Reveal';
import { collections, getCollectionProducts, formatCollectionTitle, type BluorngProduct } from '@/lib/bluorng-data';
import { useCart } from './CartContext';

interface CollectionViewProps {
  handle: string;
  products?: BluorngProduct[];
}

export default function CollectionView({ handle, products }: CollectionViewProps) {
  const collectionTitle = collections[handle]?.title || formatCollectionTitle(handle);
  const all = products && products.length > 0 ? products : getCollectionProducts(handle);
  const filterChips = ['View all', ...Array.from(new Set(all.map((p) => p.type).filter(Boolean)))];
  const [chip, setChip] = useState('View all');
  const cart = useCart();

  const items = chip === 'View all' ? all : all.filter((p) => p.type === chip);

  return (
    <div className="listing">
      <div className="listing__head">
        <h1 className="listing__title">{collectionTitle}</h1>
        <button
          type="button"
          className="listing__adv"
          onClick={() => cart.showToast('Filters coming soon')}
        >
          Filters
        </button>
      </div>

      <div className="chips" role="tablist" aria-label="Product types">
        {filterChips.map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={chip === c}
            className={`chip ${chip === c ? 'active' : ''}`}
            onClick={() => setChip(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <Reveal stagger className="pgrid" as="div">
        {items.map((p) => (
          <ProductCard key={p.handle} product={p} gallery={true} />
        ))}
      </Reveal>

      {items.length === 0 && (
        <p className="listing__empty">No products in this filter yet</p>
      )}
    </div>
  );
}
