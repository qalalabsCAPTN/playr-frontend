import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import {
  isPlayrUnicommerceBrand,
  filterPlayrUnicommerceItems,
} from '../integrations/unicommerce/playr-brand';

describe('PlayR UniCommerce brand isolation', () => {
  const prev = process.env.UNICOMMERCE_BRAND_FILTER;

  afterEach(() => {
    if (prev === undefined) delete process.env.UNICOMMERCE_BRAND_FILTER;
    else process.env.UNICOMMERCE_BRAND_FILTER = prev;
  });

  beforeEach(() => {
    delete process.env.UNICOMMERCE_BRAND_FILTER;
  });

  it('accepts brands that contain playR', () => {
    expect(isPlayrUnicommerceBrand('playR')).toBe(true);
    expect(isPlayrUnicommerceBrand('playr')).toBe(true);
    expect(isPlayrUnicommerceBrand('playR GAME')).toBe(true);
    expect(isPlayrUnicommerceBrand('Official playR Kit')).toBe(true);
  });

  it('rejects StreetPlayR brands even when they contain playR', () => {
    expect(isPlayrUnicommerceBrand('playR STREET')).toBe(false);
    expect(isPlayrUnicommerceBrand('playR STREETWEAR')).toBe(false);
    expect(isPlayrUnicommerceBrand('streetplayr')).toBe(false);
    expect(isPlayrUnicommerceBrand('Street PlayR')).toBe(false);
  });

  it('rejects brands without playR', () => {
    expect(isPlayrUnicommerceBrand('other')).toBe(false);
    expect(isPlayrUnicommerceBrand('')).toBe(false);
    expect(isPlayrUnicommerceBrand(null)).toBe(false);
  });

  it('honors UNICOMMERCE_BRAND_FILTER exact override', () => {
    process.env.UNICOMMERCE_BRAND_FILTER = 'playR GAME';
    expect(isPlayrUnicommerceBrand('playR GAME')).toBe(true);
    expect(isPlayrUnicommerceBrand('playR')).toBe(false);
  });

  it('filters mixed catalog', () => {
    const { kept, skipped } = filterPlayrUnicommerceItems([
      { brand: 'playR', sku: 'A' },
      { brand: 'playR STREET', sku: 'B' },
      { brand: 'playR Athletics', sku: 'C' },
      { brand: 'other', sku: 'D' },
    ]);
    expect(kept.map((i) => i.sku)).toEqual(['A', 'C']);
    expect(skipped).toBe(2);
  });
});
