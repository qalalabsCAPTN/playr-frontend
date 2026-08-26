import { BluorngProduct } from './bluorng-data';

export const SIZE_SETS: Record<string, string[]> = {
  Caps: ['S/M', 'M/L', 'One Size'],
  Headwear: ['One Size'],
  Goggles: ['One Size'],
  'Swim Caps': ['Kids', 'Adult'],
};

export const UNAVAILABLE_SIZES: Record<string, string[]> = {
  Caps: ['One Size'],
  'Swim Caps': [],
};

export const COLOR_OPTIONS = [
  { id: 'red', label: 'Red', hex: '#b42318' },
  { id: 'maroon', label: 'Maroon', hex: '#7a1f2b' },
  { id: 'pink', label: 'Pink', hex: '#d46a8c' },
  { id: 'orange', label: 'Orange', hex: '#e06b1f' },
  { id: 'blue', label: 'Blue', hex: '#2f5f9a' },
  { id: 'green', label: 'Green', hex: '#2d6a4f' },
  { id: 'grey', label: 'Grey', hex: '#6b7280' },
  { id: 'silver', label: 'Silver', hex: '#c0c4c8' },
  { id: 'black', label: 'Black', hex: '#171717' },
] as const;

export type ColorId = (typeof COLOR_OPTIONS)[number]['id'];

export const PRICE_BANDS = [
  { id: '0-500', label: 'Under ₹500', min: 0, max: 499 },
  { id: '500-800', label: '₹500 – ₹800', min: 500, max: 800 },
  { id: '800-1200', label: '₹800 – ₹1,200', min: 801, max: 1200 },
  { id: '1200+', label: 'Over ₹1,200', min: 1201, max: Infinity },
] as const;

export type SortOrder = 'default' | 'price-low' | 'price-high' | 'name';

export type AvailabilityFilter = '' | 'in' | 'out';

export interface ProductFilterState {
  categories: string[];
  sizes: string[];
  colors: string[];
  prices: string[];
  availability: AvailabilityFilter;
  sort: SortOrder;
}

export const EMPTY_FILTERS: ProductFilterState = {
  categories: [],
  sizes: [],
  colors: [],
  prices: [],
  availability: '',
  sort: 'default',
};

export function getAvailableSizes(product: BluorngProduct): string[] {
  const sizes = SIZE_SETS[product.type] || ['One Size'];
  const unavailable = UNAVAILABLE_SIZES[product.type] || [];
  return sizes.filter((size) => !unavailable.includes(size));
}

export function getProductColorIds(product: BluorngProduct): string[] {
  const title = product.title.toLowerCase();
  return COLOR_OPTIONS.filter((color) => {
    if (color.id === 'grey') return /\bgrey\b|\bgray\b/.test(title);
    if (color.id === 'blue') return /\bblue\b/.test(title);
    if (color.id === 'green') return /\bgreen\b/.test(title);
    return title.includes(color.id);
  }).map((color) => color.id);
}

export function getFilterFacets(products: BluorngProduct[]) {
  const categories = [...new Set(products.map((p) => p.type).filter(Boolean))].sort();
  const sizes = [...new Set(products.flatMap(getAvailableSizes))].sort((a, b) => a.localeCompare(b));
  const colorIds = new Set(products.flatMap(getProductColorIds));
  const colors = COLOR_OPTIONS.filter((color) => colorIds.has(color.id));
  const prices = PRICE_BANDS.filter((band) =>
    products.some((product) => product.price >= band.min && product.price <= band.max)
  );
  const inStock = products.some((product) => !product.soldOut);
  const outOfStock = products.some((product) => product.soldOut);
  return { categories, sizes, colors, prices, inStock, outOfStock };
}

export function applyProductFilters(products: BluorngProduct[], filters: ProductFilterState): BluorngProduct[] {
  let next = products.filter((product) => {
    if (filters.categories.length && !filters.categories.includes(product.type)) return false;
    if (filters.sizes.length) {
      const available = getAvailableSizes(product);
      if (!filters.sizes.some((size) => available.includes(size))) return false;
    }
    if (filters.colors.length) {
      const ids = getProductColorIds(product);
      if (!filters.colors.some((color) => ids.includes(color))) return false;
    }
    if (filters.prices.length) {
      const bands = PRICE_BANDS.filter((band) => filters.prices.includes(band.id));
      if (!bands.some((band) => product.price >= band.min && product.price <= band.max)) return false;
    }
    if (filters.availability === 'in' && product.soldOut) return false;
    if (filters.availability === 'out' && !product.soldOut) return false;
    return true;
  });

  next = [...next];
  if (filters.sort === 'price-low') next.sort((a, b) => a.price - b.price);
  else if (filters.sort === 'price-high') next.sort((a, b) => b.price - a.price);
  else if (filters.sort === 'name') next.sort((a, b) => a.title.localeCompare(b.title));
  return next;
}

export function countActiveFilters(filters: ProductFilterState): number {
  return filters.categories.length + filters.sizes.length + filters.colors.length + filters.prices.length + (filters.availability ? 1 : 0);
}

export function toggleListValue(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function decodeList(raw: string | null): string[] {
  if (!raw) return [];
  return raw.split(',').map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  }).filter(Boolean);
}

const SORT_VALUES: SortOrder[] = ['default', 'price-low', 'price-high', 'name'];

export function parseFilterSearchParams(params: URLSearchParams): ProductFilterState {
  const sortRaw = params.get('sort') || 'default';
  const stock = params.get('stock');
  return {
    categories: decodeList(params.get('cat')),
    sizes: decodeList(params.get('size')),
    colors: decodeList(params.get('color')),
    prices: decodeList(params.get('price')),
    availability: stock === 'in' || stock === 'out' ? stock : '',
    sort: SORT_VALUES.includes(sortRaw as SortOrder) ? (sortRaw as SortOrder) : 'default',
  };
}

export function serializeFilterSearchParams(filters: ProductFilterState): string {
  const params = new URLSearchParams();
  if (filters.categories.length) params.set('cat', filters.categories.join(','));
  if (filters.sizes.length) params.set('size', filters.sizes.join(','));
  if (filters.colors.length) params.set('color', filters.colors.join(','));
  if (filters.prices.length) params.set('price', filters.prices.join(','));
  if (filters.availability) params.set('stock', filters.availability);
  if (filters.sort !== 'default') params.set('sort', filters.sort);
  return params.toString();
}

export function getActiveFilterPills(filters: ProductFilterState): Array<{ key: string; group: keyof Omit<ProductFilterState, 'sort'>; value: string; label: string }> {
  const pills: Array<{ key: string; group: keyof Omit<ProductFilterState, 'sort'>; value: string; label: string }> = [];
  filters.categories.forEach((value) => pills.push({ key: `cat-${value}`, group: 'categories', value, label: value }));
  filters.sizes.forEach((value) => pills.push({ key: `size-${value}`, group: 'sizes', value, label: value }));
  filters.colors.forEach((value) => {
    const color = COLOR_OPTIONS.find((item) => item.id === value);
    pills.push({ key: `color-${value}`, group: 'colors', value, label: color?.label || value });
  });
  filters.prices.forEach((value) => {
    const band = PRICE_BANDS.find((item) => item.id === value);
    pills.push({ key: `price-${value}`, group: 'prices', value, label: band?.label || value });
  });
  if (filters.availability === 'in') pills.push({ key: 'stock-in', group: 'availability', value: 'in', label: 'In stock' });
  if (filters.availability === 'out') pills.push({ key: 'stock-out', group: 'availability', value: 'out', label: 'Out of stock' });
  return pills;
}
