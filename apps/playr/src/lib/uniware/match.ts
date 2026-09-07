import type { UniwareCatalogItem } from './types';
import skuMapJson from './sku-map.json';

const FOREIGN = [
  'jersey', 'polo', 'singlet', 'sipper', 'bottle', 'door', 'resistance',
  'pack of', 'set for', 'combo', 'tummy', 'helmet', 'kid-8',
];

export function isPlayrMainBrand(brand?: string | null): boolean {
  const n = String(brand || '')
    .replace(/[®™]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  if (!n) return false;
  if (n === 'playr street' || n === 'streetplayr' || n === 'street playr') return false;
  return n === 'playr' || n.startsWith('playr x') || n.startsWith('playr ×');
}

export function normalizeName(value: string): string {
  return String(value || '')
    .toLowerCase()
    .replace(/&amp;/g, '&')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function colorFromTitle(title: string): string {
  const dash = title.split('—');
  if (dash.length > 1) return normalizeName(dash[dash.length - 1]);
  return '';
}

export function loadSkuMap(): Record<string, string> {
  return { ...(skuMapJson as Record<string, string>) };
}

export interface MatchTarget {
  key: string;
  title: string;
  sku?: string;
}

export interface CatalogMatch {
  key: string;
  sku: string;
  item: UniwareCatalogItem;
  matchedBy: 'sku-map' | 'name';
}

function requiredPhrases(target: MatchTarget): string[] {
  const handle = normalizeName(target.key.replace(/-/g, ' '));
  const title = normalizeName(target.title);
  const hay = `${handle} ${title}`;
  if (hay.includes('mesh cap')) return ['mesh cap'];
  if (hay.includes('bucket hat')) return ['bucket hat'];
  if (hay.includes('match hat')) return ['match hat'];
  if (hay.includes('match cap')) return ['match cap'];
  if (hay.includes('swim cap') || hay.includes('silicone cap')) return ['silicone cap', 'swimming silicone'];
  if (hay.includes('goggle')) return ['goggle'];
  return [];
}

function passesTypeGate(target: MatchTarget, item: UniwareCatalogItem): boolean {
  const hay = normalizeName(`${item.name} ${item.skuCode}`);
  const title = normalizeName(target.title);
  if (FOREIGN.some((token) => hay.includes(token) && !title.includes(token.split(' ')[0]))) {
    return false;
  }
  const required = requiredPhrases(target);
  if (!required.length) return false;
  return required.some((phrase) => hay.includes(phrase) || hay.includes(phrase.replace('silicone cap', 'silicone ap')));
}

function colorScore(targetColor: string, itemName: string, itemColor = ''): number {
  if (!targetColor) return 0;
  const hay = `${normalizeName(itemName)} ${normalizeName(itemColor)}`;
  const parts = targetColor.split(' ').filter(Boolean);
  if (!parts.length) return 0;
  if (hay.includes(targetColor)) return 20;
  if (parts.every((part) => hay.includes(part))) return 14;
  if (parts.some((part) => hay.includes(part))) return 4;
  return -8;
}

export function matchCatalogItems(
  targets: MatchTarget[],
  catalog: UniwareCatalogItem[],
  skuMap: Record<string, string> = loadSkuMap()
): { matches: CatalogMatch[]; unmatched: Array<{ key: string; title: string; sku?: string; reason: string }> } {
  const bySku = new Map(catalog.map((item) => [item.skuCode, item]));
  const playrItems = catalog.filter((item) => isPlayrMainBrand(item.brand));
  const matches: CatalogMatch[] = [];
  const unmatched: Array<{ key: string; title: string; sku?: string; reason: string }> = [];

  for (const target of targets) {
    const mappedSku = skuMap[target.key];
    if (mappedSku && bySku.has(mappedSku)) {
      matches.push({
        key: target.key,
        sku: mappedSku,
        item: bySku.get(mappedSku)!,
        matchedBy: 'sku-map',
      });
      continue;
    }

    const color = colorFromTitle(target.title);
    const candidates = playrItems.filter((item) => passesTypeGate(target, item));
    let best: { item: UniwareCatalogItem; score: number } | null = null;
    for (const item of candidates) {
      const score = colorScore(color, item.name);
      if (!best || score > best.score) best = { item, score };
    }

    if (best && best.score >= (color ? 14 : 0) && candidates.length <= 12) {
      matches.push({
        key: target.key,
        sku: best.item.skuCode,
        item: best.item,
        matchedBy: 'name',
      });
    } else {
      unmatched.push({
        key: target.key,
        title: target.title,
        sku: target.sku,
        reason: mappedSku
          ? `sku-map ${mappedSku} not in Uniware catalog`
          : best
            ? `no safe Uniware match (best ${best.item.skuCode} score ${best.score})`
            : 'no Uniware SKU for this product',
      });
    }
  }

  return { matches, unmatched };
}

