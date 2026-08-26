'use client';

import {
  AvailabilityFilter,
  COLOR_OPTIONS,
  PRICE_BANDS,
  ProductFilterState,
  SortOrder,
  toggleListValue,
} from '@/lib/product-filters';

export interface FilterFacets {
  categories: string[];
  sizes: string[];
  colors: typeof COLOR_OPTIONS[number][] | readonly { id: string; label: string; hex: string }[];
  prices: typeof PRICE_BANDS[number][] | readonly { id: string; label: string }[];
  inStock: boolean;
  outOfStock: boolean;
}

interface ProductFilterPanelProps {
  facets: FilterFacets;
  value: ProductFilterState;
  onChange: (next: ProductFilterState) => void;
}

const SORT_OPTIONS: Array<{ id: SortOrder; label: string }> = [
  { id: 'default', label: 'Featured' },
  { id: 'price-low', label: 'Price Low→High' },
  { id: 'price-high', label: 'Price High→Low' },
  { id: 'name', label: 'A – Z' },
];

function Chip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className={`filter-chip ${active ? 'active' : ''}`} aria-pressed={active} onClick={onClick}>
      {label}
    </button>
  );
}

export default function ProductFilterPanel({ facets, value, onChange }: ProductFilterPanelProps) {
  const toggle = (group: 'categories' | 'sizes' | 'colors' | 'prices', item: string) => {
    onChange({ ...value, [group]: toggleListValue(value[group], item) });
  };

  const setAvailability = (next: AvailabilityFilter) => {
    onChange({ ...value, availability: value.availability === next ? '' : next });
  };

  return (
    <div className="filter-panel">
      <section className="filter-section">
        <h4>Sort By</h4>
        <div className="filter-chips">
          {SORT_OPTIONS.map((option) => (
            <Chip
              key={option.id}
              label={option.label}
              active={value.sort === option.id}
              onClick={() => onChange({ ...value, sort: option.id })}
            />
          ))}
        </div>
      </section>

      {facets.categories.length > 1 && (
        <section className="filter-section">
          <h4>Type</h4>
          <div className="filter-chips">
            {facets.categories.map((category) => (
              <Chip
                key={category}
                label={category}
                active={value.categories.includes(category)}
                onClick={() => toggle('categories', category)}
              />
            ))}
          </div>
        </section>
      )}

      {facets.sizes.length > 0 && (
        <section className="filter-section">
          <h4>Size</h4>
          <div className="filter-chips">
            {facets.sizes.map((size) => (
              <Chip
                key={size}
                label={size}
                active={value.sizes.includes(size)}
                onClick={() => toggle('sizes', size)}
              />
            ))}
          </div>
        </section>
      )}

      {facets.colors.length > 0 && (
        <section className="filter-section">
          <h4>Color</h4>
          <div className="filter-swatches">
            {facets.colors.map((color) => {
              const selected = value.colors.includes(color.id);
              return (
                <button
                  key={color.id}
                  type="button"
                  className={`filter-swatch ${selected ? 'is-active' : ''}`}
                  style={{ background: color.hex }}
                  aria-pressed={selected}
                  aria-label={color.label}
                  title={color.label}
                  onClick={() => toggle('colors', color.id)}
                />
              );
            })}
          </div>
        </section>
      )}

      {(facets.inStock || facets.outOfStock) && (
        <section className="filter-section">
          <h4>Availability</h4>
          <div className="filter-chips">
            {facets.inStock && (
              <Chip label="In stock" active={value.availability === 'in'} onClick={() => setAvailability('in')} />
            )}
            {facets.outOfStock && (
              <Chip label="Out of stock" active={value.availability === 'out'} onClick={() => setAvailability('out')} />
            )}
          </div>
        </section>
      )}

      {facets.prices.length > 0 && (
        <section className="filter-section">
          <h4>Price</h4>
          <div className="filter-chips">
            {facets.prices.map((band) => (
              <Chip
                key={band.id}
                label={band.label}
                active={value.prices.includes(band.id)}
                onClick={() => toggle('prices', band.id)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
