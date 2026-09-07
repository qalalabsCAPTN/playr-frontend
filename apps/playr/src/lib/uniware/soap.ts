import { getUniwareConfig, uniwareSoapUrl } from './config';
import type { UniwareCatalogItem, UniwareItemDetail } from './types';

function xmlEscape(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function getTagValue(xml: string, tagName: string): string {
  const regex = new RegExp(`<(?:[^>:]+:)?${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[^>:]+:)?${tagName}>`, 'i');
  const match = xml.match(regex);
  if (!match) return '';
  return decodeXmlText(match[1].trim());
}

export function getTagBlocks(xml: string, tagName: string): string[] {
  const regex = new RegExp(`<(?:[^>:]+:)?${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[^>:]+:)?${tagName}>`, 'gi');
  const blocks: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xml)) !== null) {
    blocks.push(match[1].trim());
  }
  return blocks;
}

function decodeXmlText(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

async function soapRequest(operation: string, innerXml: string): Promise<string> {
  const config = getUniwareConfig();
  const envelope = `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ser="http://uniware.unicommerce.com/services/">
  <soapenv:Header>
    <wsse:Security xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
      <wsse:UsernameToken>
        <wsse:Username>${xmlEscape(config.username)}</wsse:Username>
        <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordText">${xmlEscape(config.password)}</wsse:Password>
      </wsse:UsernameToken>
    </wsse:Security>
  </soapenv:Header>
  <soapenv:Body>${innerXml}</soapenv:Body>
</soapenv:Envelope>`;

  const response = await fetch(uniwareSoapUrl(config), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/xml; charset=utf-8',
      SOAPAction: operation,
      Facility: config.facilityCode,
    },
    body: envelope,
    signal: AbortSignal.timeout(30000),
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Uniware SOAP ${operation} HTTP ${response.status}`);
  }
  if (/SOAP-ENV:Fault|soapenv:Fault|faultstring/i.test(text)) {
    const fault = getTagValue(text, 'faultstring') || getTagValue(text, 'Message') || 'SOAP fault';
    throw new Error(`Uniware SOAP ${operation} fault: ${fault}`);
  }
  return text;
}

function parseCatalogItem(block: string): UniwareCatalogItem | null {
  const skuCode = getTagValue(block, 'SKUCode') || getTagValue(block, 'SkuCode');
  if (!skuCode) return null;
  return {
    skuCode,
    name: getTagValue(block, 'Name'),
    brand: getTagValue(block, 'Brand'),
    gstTaxTypeCode: getTagValue(block, 'GstTaxTypeCode'),
    hsnCode: getTagValue(block, 'HSNCode'),
    enabled: getTagValue(block, 'Enabled') !== 'false',
  };
}

export async function searchItemTypesPage(start: number, length = 100): Promise<{
  totalRecords: number;
  items: UniwareCatalogItem[];
}> {
  const xml = await soapRequest(
    'SearchItemTypesRequest',
    `<ser:SearchItemTypesRequest>
      <ser:SearchOptions>
        <ser:DisplayStart>${start}</ser:DisplayStart>
        <ser:DisplayLength>${length}</ser:DisplayLength>
      </ser:SearchOptions>
    </ser:SearchItemTypesRequest>`
  );

  const successful = /<Successful>\s*true\s*<\/Successful>/i.test(xml);
  if (!successful) {
    return { totalRecords: 0, items: [] };
  }

  const items = getTagBlocks(xml, 'ItemType')
    .map(parseCatalogItem)
    .filter((item): item is UniwareCatalogItem => Boolean(item));

  return {
    totalRecords: parseInt(getTagValue(xml, 'TotalRecords'), 10) || items.length,
    items,
  };
}

export async function searchAllItemTypes(): Promise<UniwareCatalogItem[]> {
  const pageSize = 100;
  const first = await searchItemTypesPage(0, pageSize);
  const all = [...first.items];
  const total = first.totalRecords || first.items.length;

  for (let start = pageSize; start < total; start += pageSize) {
    const page = await searchItemTypesPage(start, pageSize);
    if (!page.items.length) break;
    all.push(...page.items);
    if (page.items.length < pageSize) break;
  }

  return all;
}

export async function getItemType(sku: string): Promise<UniwareItemDetail | null> {
  const xml = await soapRequest(
    'GetItemTypeRequest',
    `<ser:GetItemTypeRequest><ser:SkuCode>${xmlEscape(sku)}</ser:SkuCode></ser:GetItemTypeRequest>`
  );

  if (!/<Successful>\s*true\s*<\/Successful>/i.test(xml)) return null;

  const skuCode = getTagValue(xml, 'SkuCode');
  if (!skuCode) return null;

  return {
    skuCode,
    name: getTagValue(xml, 'Name'),
    brand: getTagValue(xml, 'Brand'),
    gstTaxTypeCode: getTagValue(xml, 'GstTaxTypeCode'),
    hsnCode: getTagValue(xml, 'HSNCode'),
    enabled: getTagValue(xml, 'Enabled') !== 'false',
    mrp: parseFloat(getTagValue(xml, 'MaxRetailPrice')) || 0,
    color: getTagValue(xml, 'Color'),
    size: getTagValue(xml, 'Size'),
    categoryCode: getTagValue(xml, 'CategoryCode'),
  };
}

export async function getItemTypesChunked(skus: string[], chunkSize = 5): Promise<Map<string, UniwareItemDetail>> {
  const unique = Array.from(new Set(skus.filter(Boolean)));
  const out = new Map<string, UniwareItemDetail>();

  for (let i = 0; i < unique.length; i += chunkSize) {
    const chunk = unique.slice(i, i + chunkSize);
    const rows = await Promise.all(chunk.map(async (sku) => {
      try {
        return await getItemType(sku);
      } catch {
        return null;
      }
    }));
    for (const row of rows) {
      if (row) out.set(row.skuCode, row);
    }
  }

  return out;
}
