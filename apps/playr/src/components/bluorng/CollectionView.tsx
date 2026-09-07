'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import ProductCard from './ProductCard';
import Reveal from './Reveal';
import ProductFilterPanel from './ProductFilterPanel';
import { collections, getCollectionProducts, formatCollectionTitle } from '@/lib/bluorng-data';
import { useUniwarePrices } from '@/lib/uniware/UniwarePriceProvider';
import {
  EMPTY_FILTERS,
  ProductFilterState,
  applyProductFilters,
  countActiveFilters,
  getActiveFilterPills,
  getFilterFacets,
  parseFilterSearchParams,
  serializeFilterSearchParams,
  toggleListValue,
} from '@/lib/product-filters';

interface CollectionViewProps {
  handle: string;
}

export default function CollectionView({ handle }: CollectionViewProps) {
  const { applyProduct } = useUniwarePrices();
  const collectionTitle = formatCollectionTitle(handle);
  const col = collections[handle] || { title: collectionTitle, description: `Explore playR ${collectionTitle} products` };
  const all = useMemo(() => getCollectionProducts(handle).map(applyProduct), [handle, applyProduct]);
  const facets = useMemo(() => getFilterFacets(all), [all]);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => parseFilterSearchParams(searchParams), [searchParams]);

  const [gridCols, setGridCols] = useState<2 | 4>(4);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draft, setDraft] = useState<ProductFilterState>(filters);

  const items = useMemo(() => applyProductFilters(all, filters), [all, filters]);
  const draftItems = useMemo(() => applyProductFilters(all, draft), [all, draft]);
  const activeCount = countActiveFilters(filters);
  const pills = getActiveFilterPills(filters);

  const writeFilters = useCallback((next: ProductFilterState) => {
    const qs = serializeFilterSearchParams(next);
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [pathname, router]);

  const openDrawer = () => {
    setDraft(filters);
    setDrawerOpen(true);
  };

  const closeDrawer = () => setDrawerOpen(false);

  const applyAndClose = () => {
    writeFilters(draft);
    setDrawerOpen(false);
  };

  const clearAndClose = () => {
    const next = { ...EMPTY_FILTERS };
    setDraft(next);
    writeFilters(next);
    setDrawerOpen(false);
  };

  const removePill = (group: keyof Omit<ProductFilterState, 'sort'>, value: string) => {
    if (group === 'availability') {
      writeFilters({ ...filters, availability: '' });
      return;
    }
    writeFilters({ ...filters, [group]: toggleListValue(filters[group], value) });
  };

  const setCategoryChip = (category: string | null) => {
    writeFilters({
      ...filters,
      categories: category ? [category] : [],
    });
  };

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen]);

  return (
    <div className="listing">
      <nav className="flex items-center gap-2 text-xs text-[var(--muted)] mb-4">
        <Link href="/" className="hover:underline">Home</Link>
        <span>/</span>
        <Link href="/collections/all-products" className="hover:underline">Collections</Link>
        <span>/</span>
        <span className="text-[var(--fg)] font-medium">{collectionTitle}</span>
      </nav>

      <div className="listing__head flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="listing__title text-2xl md:text-3xl font-extrabold tracking-tight">{collectionTitle}</h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            {col.description}
          </p>
        </div>

        <div className="density-switch" role="group" aria-label="Product grid density">
          <button
            type="button"
            onClick={() => setGridCols(2)}
            className={gridCols === 2 ? 'is-active' : ''}
            aria-pressed={gridCols === 2}
            aria-label="2 column grid"
          >
            2 Col
          </button>
          <button
            type="button"
            onClick={() => setGridCols(4)}
            className={gridCols === 4 ? 'is-active' : ''}
            aria-pressed={gridCols === 4}
            aria-label="4 column grid"
          >
            4 Col
          </button>
        </div>
      </div>

      <div className="collections-toolbar">
        {facets.categories.length > 1 && (
          <div className="chips collections-toolbar-chips">
            <button
              type="button"
              className={`chip ${filters.categories.length === 0 ? 'active' : ''}`}
              onClick={() => setCategoryChip(null)}
            >
              View all
            </button>
            {facets.categories.map((category) => (
              <button
                key={category}
                type="button"
                className={`chip ${filters.categories.length === 1 && filters.categories[0] === category ? 'active' : ''}`}
                onClick={() => setCategoryChip(category)}
              >
                {category}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          className={`listing__adv filter-trigger ${activeCount > 0 ? 'has-active' : ''}`}
          onClick={openDrawer}
          aria-expanded={drawerOpen}
          aria-controls="collection-filters"
        >
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M2 3.5h12M4.5 8h7M6.5 12.5h3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <span>Filter</span>
          {activeCount > 0 && <span className="filter-trigger__badge">{activeCount}</span>}
        </button>
      </div>

      {pills.length > 0 && (
        <div className="filter-pills mb-6">
          {pills.map((pill) => (
            <button
              key={pill.key}
              type="button"
              className="filter-pill"
              onClick={() => removePill(pill.group, pill.value)}
            >
              {pill.label}
              <span aria-hidden>×</span>
            </button>
          ))}
          <button type="button" className="filter-clear" onClick={clearAndClose}>
            Clear all
          </button>
        </div>
      )}

      <p className="collections-count">{items.length} {items.length === 1 ? 'product' : 'products'}</p>

      <Reveal stagger className="pgrid" data-cols={gridCols} as="div">
        {items.map((p) => (
          <ProductCard key={p.handle} product={p} gallery={true} />
        ))}
      </Reveal>

      {items.length === 0 && (
        <div className="filter-empty">
          <p>No products match these filters.</p>
          <button type="button" className="listing__adv" onClick={clearAndClose}>
            Clear all
          </button>
        </div>
      )}

      <div
        className={`filters-scrim ${drawerOpen ? 'open' : ''}`}
        onClick={closeDrawer}
        aria-hidden={!drawerOpen}
      />
      <aside
        id="collection-filters"
        className={`filters-drawer ${drawerOpen ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Product filters"
        aria-hidden={!drawerOpen}
        {...(!drawerOpen ? { inert: true } : {})}
      >
        <div className="filters-drawer__head">
          <div>
            <h2>Filter</h2>
            <span className="filters-drawer__count">
              {draftItems.length} {draftItems.length === 1 ? 'product' : 'products'}
            </span>
          </div>
          <button type="button" onClick={closeDrawer} aria-label="Close filters" className="filters-drawer__close">
            ×
          </button>
        </div>
        <div className="filters-drawer__body">
          <ProductFilterPanel facets={facets} value={draft} onChange={setDraft} />
        </div>
        <div className="filters-drawer__foot">
          <button type="button" className="filter-btn-secondary" onClick={clearAndClose}>
            Remove All
          </button>
          <button type="button" className="filter-btn-primary" onClick={applyAndClose}>
            Apply
          </button>
        </div>
      </aside>
    </div>
  );
}
