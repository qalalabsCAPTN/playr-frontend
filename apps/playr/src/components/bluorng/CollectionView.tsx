'use client';

import { useMemo, useState } from 'react';
import ProductCard from './ProductCard';
import { collections, getCollectionProducts, formatCollectionTitle, type BluorngProduct } from '@/lib/bluorng-data';
import { SIZE_SETS } from '@/lib/product-filters';

interface CollectionViewProps {
  handle: string;
  products?: BluorngProduct[];
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount-desc';
type PriceBand = 'all' | 'under-500' | '500-1500' | '1500-plus';

export default function CollectionView({ handle, products }: CollectionViewProps) {
  const collectionTitle = collections[handle]?.title || formatCollectionTitle(handle);
  const all = useMemo(
    () => (products && products.length > 0 ? products : getCollectionProducts(handle)),
    [products, handle]
  );

  const types = useMemo(
    () => Array.from(new Set(all.map((p) => p.type).filter(Boolean))),
    [all]
  );
  const getProductSizes = (p: BluorngProduct): string[] =>
    SIZE_SETS[p.type] || ['One Size'];

  const sizes = useMemo(() => {
    const s = new Set<string>();
    all.forEach((p) => getProductSizes(p).forEach((sz) => s.add(sz)));
    return Array.from(s);
  }, [all]);

  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedSize, setSelectedSize] = useState<string>('all');
  const [priceBand, setPriceBand] = useState<PriceBand>('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<SortOption>('featured');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const items = useMemo(() => {
    let list = all.filter((p) => {
      if (selectedType !== 'all' && p.type !== selectedType) return false;
      if (selectedSize !== 'all' && !getProductSizes(p).includes(selectedSize)) return false;
      if (inStockOnly && p.soldOut) return false;
      if (priceBand === 'under-500' && p.price >= 500) return false;
      if (priceBand === '500-1500' && (p.price < 500 || p.price > 1500)) return false;
      if (priceBand === '1500-plus' && p.price <= 1500) return false;
      return true;
    });

    if (sort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    else if (sort === 'discount-desc') {
      const pct = (p: BluorngProduct) =>
        p.compareAt && p.compareAt > p.price ? (p.compareAt - p.price) / p.compareAt : 0;
      list = [...list].sort((a, b) => pct(b) - pct(a));
    }

    return list;
  }, [all, selectedType, selectedSize, inStockOnly, priceBand, sort]);

  const activeFilters: Array<{ key: string; label: string; clear: () => void }> = [];
  if (selectedType !== 'all') {
    activeFilters.push({ key: 'type', label: selectedType, clear: () => setSelectedType('all') });
  }
  if (selectedSize !== 'all') {
    activeFilters.push({ key: 'size', label: `Size: ${selectedSize}`, clear: () => setSelectedSize('all') });
  }
  if (priceBand !== 'all') {
    const labels: Record<Exclude<PriceBand, 'all'>, string> = {
      'under-500': 'Under ₹500',
      '500-1500': '₹500 – ₹1,500',
      '1500-plus': '₹1,500+',
    };
    activeFilters.push({ key: 'price', label: labels[priceBand], clear: () => setPriceBand('all') });
  }
  if (inStockOnly) {
    activeFilters.push({ key: 'stock', label: 'In Stock Only', clear: () => setInStockOnly(false) });
  }

  const clearAll = () => {
    setSelectedType('all');
    setSelectedSize('all');
    setPriceBand('all');
    setInStockOnly(false);
    setSort('featured');
  };

  const filterControls = (
    <div className="plp__filters-inner">
      {types.length > 0 && (
        <div className="plp__filter-group">
          <h4>Category</h4>
          <div className="plp__filter-opts">
            <button
              type="button"
              className={`chip ${selectedType === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedType('all')}
            >
              All
            </button>
            {types.map((t) => (
              <button
                key={t}
                type="button"
                className={`chip ${selectedType === t ? 'active' : ''}`}
                onClick={() => setSelectedType(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      )}

      {sizes.length > 0 && (
        <div className="plp__filter-group">
          <h4>Size</h4>
          <div className="plp__filter-opts">
            <button
              type="button"
              className={`chip ${selectedSize === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedSize('all')}
            >
              All
            </button>
            {sizes.map((s) => (
              <button
                key={s}
                type="button"
                className={`chip ${selectedSize === s ? 'active' : ''}`}
                onClick={() => setSelectedSize(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="plp__filter-group">
        <h4>Price</h4>
        <div className="plp__filter-opts">
          {(
            [
              ['all', 'All'],
              ['under-500', 'Under ₹500'],
              ['500-1500', '₹500 – ₹1,500'],
              ['1500-plus', '₹1,500+'],
            ] as Array<[PriceBand, string]>
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={`chip ${priceBand === val ? 'active' : ''}`}
              onClick={() => setPriceBand(val)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="plp__filter-group">
        <h4>Availability</h4>
        <label className="plp__checkbox">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
          />
          <span>In stock only</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="listing">
      <div className="listing__head">
        <div>
          <h1 className="listing__title">{collectionTitle}</h1>
          <p className="plp__count">{items.length} {items.length === 1 ? 'Product' : 'Products'}</p>
        </div>
        <div className="plp__toolbar">
          <label className="sr-only" htmlFor="plp-sort">Sort products</label>
          <select
            id="plp-sort"
            className="plp__sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="discount-desc">Discount: High to Low</option>
          </select>
          <button
            type="button"
            className="listing__adv"
            onClick={() => setDrawerOpen(true)}
          >
            Filters{activeFilters.length > 0 ? ` (${activeFilters.length})` : ''}
          </button>
        </div>
      </div>

      {activeFilters.length > 0 && (
        <div className="plp__active-chips">
          {activeFilters.map((f) => (
            <button key={f.key} type="button" className="plp__active-chip" onClick={f.clear}>
              <span>{f.label}</span>
              <span aria-hidden="true">×</span>
            </button>
          ))}
          <button type="button" className="plp__clear" onClick={clearAll}>
            Clear all
          </button>
        </div>
      )}

      <div className="plp__layout">
        <aside className="plp__sidebar" aria-label="Filters">
          <div className="plp__sidebar-head">
            <span>Filters</span>
            {activeFilters.length > 0 && (
              <button type="button" className="plp__clear" onClick={clearAll}>
                Clear all
              </button>
            )}
          </div>
          {filterControls}
        </aside>

        <div className="plp__main">
          <div className="pgrid">
            {items.map((p) => (
              <ProductCard key={p.handle} product={p} gallery={true} />
            ))}
          </div>

          {items.length === 0 && (
            <div className="listing__empty">
              <p>No products match the selected filters.</p>
              <button type="button" className="pill" style={{ marginTop: 14 }} onClick={clearAll}>
                Reset filters
              </button>
            </div>
          )}
        </div>
      </div>

      {drawerOpen && (
        <div className="plp__sheet-overlay" onClick={() => setDrawerOpen(false)}>
          <div className="plp__sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Filter products">
            <div className="plp__sheet-head">
              <h3>Filters</h3>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close filters">×</button>
            </div>
            <div className="plp__sheet-body">{filterControls}</div>
            <div className="plp__sheet-foot">
              <button type="button" className="pill pill--ghost" onClick={clearAll}>Clear all</button>
              <button type="button" className="pill" onClick={() => setDrawerOpen(false)}>
                View {items.length} results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
