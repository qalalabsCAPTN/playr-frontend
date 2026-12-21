/**
 * Inventory row helpers that work with both live StreetPlayR-shared columns
 * (`quantity` / `reserved_quantity`) and PlayR migration columns (`on_hand` / `reserved`).
 */

export type InventoryRow = Record<string, unknown> | null | undefined;

export function inventoryOnHand(inv: InventoryRow): number {
  if (!inv) return 0;
  const raw = inv.on_hand ?? inv.quantity ?? 0;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function inventoryReserved(inv: InventoryRow): number {
  if (!inv) return 0;
  const raw = inv.reserved ?? inv.reserved_quantity ?? 0;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** null = no inventory row (treat as available until UniCommerce seeds stock). */
export function inventoryAvailable(inv: InventoryRow): number | null {
  if (!inv) return null;
  return Math.max(0, inventoryOnHand(inv) - inventoryReserved(inv));
}

export function usesOnHandSchema(inv: InventoryRow): boolean {
  if (!inv) return false;
  return Object.prototype.hasOwnProperty.call(inv, 'on_hand') ||
    (Object.prototype.hasOwnProperty.call(inv, 'reserved') &&
      !Object.prototype.hasOwnProperty.call(inv, 'reserved_quantity'));
}

export function reservePatch(inv: NonNullable<InventoryRow>, quantity: number) {
  const qty = Math.max(0, Math.floor(quantity));
  if (usesOnHandSchema(inv)) {
    return {
      reserved: inventoryReserved(inv) + qty,
      updated_at: new Date().toISOString(),
    };
  }
  return {
    reserved_quantity: inventoryReserved(inv) + qty,
    updated_at: new Date().toISOString(),
  };
}

export function convertPatch(inv: NonNullable<InventoryRow>, quantity: number) {
  const qty = Math.max(0, Math.floor(quantity));
  if (usesOnHandSchema(inv)) {
    return {
      on_hand: Math.max(0, inventoryOnHand(inv) - qty),
      reserved: Math.max(0, inventoryReserved(inv) - qty),
      updated_at: new Date().toISOString(),
    };
  }
  return {
    quantity: Math.max(0, inventoryOnHand(inv) - qty),
    reserved_quantity: Math.max(0, inventoryReserved(inv) - qty),
    updated_at: new Date().toISOString(),
  };
}

export function unavailableSeedPatch(inv: InventoryRow) {
  if (inv && usesOnHandSchema(inv)) {
    return { on_hand: 0, updated_at: new Date().toISOString() };
  }
  return { quantity: 0, updated_at: new Date().toISOString() };
}

export function newInventoryInsert(variantId: string, available: boolean) {
  // Never invent a fake on-hand count. Unavailable = 0. Available with no
  // UniCommerce row is omitted by callers (missing row = sellable).
  return {
    variant_id: variantId,
    quantity: available ? 0 : 0,
    on_hand: 0,
    reserved: 0,
    reserved_quantity: 0,
  };
}
