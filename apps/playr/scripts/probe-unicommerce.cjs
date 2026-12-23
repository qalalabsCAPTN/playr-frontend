/**
 * One-shot Uniware connectivity probe (PlayR).
 * Loads apps/playr/.env.local and exercises SOAP GetItemTypeRequest.
 * Does not print secrets.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.resolve(__dirname, '..');
const envPath = path.join(root, '.env.local');

function loadEnv(file) {
  if (!fs.existsSync(file)) throw new Error(`Missing ${file}`);
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i < 0) continue;
    const k = line.slice(0, i).trim();
    let v = line.slice(i + 1);
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    if (process.env[k] === undefined) process.env[k] = v;
  }
}

function getTagValue(xml, tagName) {
  const regex = new RegExp(
    `<([^>:]+:)?${tagName}(\\s[^>]*|\\s*)>([\\s\\S]*?)<\\/\\1?${tagName}>`
  );
  const match = xml.match(regex);
  if (!match) return '';
  return match[3].trim().replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
}

async function main() {
  loadEnv(envPath);

  const apiUrl = (process.env.UNICOMMERCE_API_URL || '').replace(/\/+$/, '');
  const username = process.env.UNICOMMERCE_USERNAME || '';
  const password = process.env.UNICOMMERCE_PASSWORD || '';
  const facility = process.env.UNICOMMERCE_FACILITY_CODE || '';
  const channel = process.env.UNICOMMERCE_CHANNEL_CODE || '';
  const probeSku = process.env.UNICOMMERCE_PROBE_SKU || 'DEMO-SKU';

  console.log(
    JSON.stringify(
      {
        apiUrl,
        username,
        facility,
        channel,
        passwordSet: Boolean(password),
        passwordLen: password.length,
        demoMode: process.env.DEMO_INVENTORY_MODE === 'true',
        webhookSecretSet: Boolean(process.env.UNICOMMERCE_WEBHOOK_SECRET),
        channelSecretSet: Boolean(process.env.UNICOMMERCE_CHANNEL_SECRET),
        channelUsernameSet: Boolean(process.env.UNICOMMERCE_CHANNEL_USERNAME),
      },
      null,
      2
    )
  );

  if (!apiUrl || !username || !password) {
    console.log('PROBE_FAIL missing credentials');
    process.exit(2);
  }

  const soapUrl = new URL('services/soap/', `${apiUrl}/`);
  soapUrl.searchParams.set('version', '1.9');
  if (facility) soapUrl.searchParams.set('facility', facility);

  const body = `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ser="http://uniware.unicommerce.com/services/">
  <soapenv:Header>
    <wsse:Security xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
      <wsse:UsernameToken>
        <wsse:Username>${username}</wsse:Username>
        <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordText">${password}</wsse:Password>
      </wsse:UsernameToken>
    </wsse:Security>
  </soapenv:Header>
  <soapenv:Body>
    <ser:GetItemTypeRequest><ser:SkuCode>${probeSku}</ser:SkuCode></ser:GetItemTypeRequest>
  </soapenv:Body>
</soapenv:Envelope>`;

  const res = await fetch(soapUrl.toString(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/xml; charset=utf-8',
      SOAPAction: 'GetItemTypeRequest',
      Facility: facility,
      'x-correlation-id': `probe_${crypto.randomBytes(4).toString('hex')}`,
    },
    body,
    signal: AbortSignal.timeout(30000),
  });

  const text = await res.text();
  const fault = getTagValue(text, 'faultstring') || getTagValue(text, 'Fault');
  const successful = getTagValue(text, 'Successful') || getTagValue(text, 'successful');
  const brand = getTagValue(text, 'Brand');
  const sku = getTagValue(text, 'SkuCode') || getTagValue(text, 'skuCode');
  const message = getTagValue(text, 'Message') || getTagValue(text, 'message');

  console.log(
    JSON.stringify(
      {
        httpStatus: res.status,
        soapUrlHost: soapUrl.host,
        successful: successful || null,
        fault: fault || null,
        message: message || null,
        probeSku,
        returnedSku: sku || null,
        returnedBrand: brand || null,
        bodySnippet: text.slice(0, 400).replace(/\s+/g, ' '),
      },
      null,
      2
    )
  );

  // Auth works if we get SOAP XML back (even SKU-not-found), not HTTP 401/403/fault auth.
  const authFail =
    res.status === 401 ||
    res.status === 403 ||
    /unauthorized|invalid.*(user|pass|credential)/i.test(fault || '') ||
    /unauthorized|invalid.*(user|pass|credential)/i.test(message || '');

  if (authFail) {
    console.log('PROBE_AUTH_FAIL');
    process.exit(3);
  }
  if (res.status >= 500 && !text.includes('ItemType')) {
    console.log('PROBE_HTTP_FAIL');
    process.exit(4);
  }
  console.log('PROBE_AUTH_OK');

  // Sample catalog brand mix (first page) to validate playR vs playR STREET filter.
  const searchBody = `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ser="http://uniware.unicommerce.com/services/">
  <soapenv:Header>
    <wsse:Security xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
      <wsse:UsernameToken>
        <wsse:Username>${username}</wsse:Username>
        <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordText">${password}</wsse:Password>
      </wsse:UsernameToken>
    </wsse:Security>
  </soapenv:Header>
  <soapenv:Body>
    <ser:SearchItemTypesRequest>
      <ser:SearchOptions>
        <ser:DisplayStart>0</ser:DisplayStart>
        <ser:DisplayLength>50</ser:DisplayLength>
      </ser:SearchOptions>
    </ser:SearchItemTypesRequest>
  </soapenv:Body>
</soapenv:Envelope>`;

  const searchRes = await fetch(soapUrl.toString(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/xml; charset=utf-8',
      SOAPAction: 'SearchItemTypesRequest',
      Facility: facility,
    },
    body: searchBody,
    signal: AbortSignal.timeout(45000),
  });
  const searchXml = await searchRes.text();
  const brandBlocks = [];
  const brandRe = /<(?:[\w-]+:)?Brand(?:\s[^>]*)?>([\s\S]*?)<\/(?:[\w-]+:)?Brand>/g;
  let bm;
  while ((bm = brandRe.exec(searchXml)) !== null) {
    brandBlocks.push(bm[1].trim().replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'));
  }
  const counts = {};
  for (const b of brandBlocks) {
    const key = b || '(empty)';
    counts[key] = (counts[key] || 0) + 1;
  }
  const sample = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15);
  console.log(JSON.stringify({ searchHttp: searchRes.status, brandSample: sample, totalBrandTags: brandBlocks.length }, null, 2));
}

main().catch((err) => {
  console.error('PROBE_ERROR', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
