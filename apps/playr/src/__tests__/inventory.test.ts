import { describe, expect, it } from 'vitest';
import {
  convertPatch,
  inventoryAvailable,
  inventoryOnHand,
  inventoryReserved,
  reservePatch,
  usesOnHandSchema,
} from '../lib/db/inventory';

describe('inventory schema adapters', () => {
  it('reads live quantity / reserved_quantity columns', () => {
    const inv = { quantity: 10, reserved_quantity: 3 };
    expect(inventoryOnHand(inv)).toBe(10);
    expect(inventoryReserved(inv)).toBe(3);
    expect(inventoryAvailable(inv)).toBe(7);
    expect(usesOnHandSchema(inv)).toBe(false);
  });

  it('reads migration on_hand / reserved columns', () => {
    const inv = { on_hand: 8, reserved: 2 };
    expect(inventoryAvailable(inv)).toBe(6);
    expect(usesOnHandSchema(inv)).toBe(true);
  });

  it('missing row is null available (sellable until UniCommerce seeds stock)', () => {
    expect(inventoryAvailable(null)).toBeNull();
  });

  it('reserve/convert patches match detected schema', () => {
    const live = { quantity: 10, reserved_quantity: 1 };
    expect(reservePatch(live, 2).reserved_quantity).toBe(3);
    expect(convertPatch(live, 2).quantity).toBe(8);

    const mig = { on_hand: 10, reserved: 1 };
    expect(reservePatch(mig, 2).reserved).toBe(3);
    expect(convertPatch(mig, 2).on_hand).toBe(8);
  });
});
