import fs from 'node:fs';
import path from 'node:path';

function loadEnvLocal(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    if (!line || line.trim().startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i < 0) continue;
    const k = line.slice(0, i).trim();
    let v = line.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnvLocal(path.join(process.cwd(), '.env.local'));
loadEnvLocal(path.join(process.cwd(), 'apps/playr/.env.local'));

async function main() {
  const { syncUniwarePrices } = await import('../src/lib/uniware/sync');
  const result = await syncUniwarePrices();
  console.log(JSON.stringify({
    ok: result.ok,
    error: result.error,
    facility: result.facility,
    catalogCount: result.catalogCount,
    playrCount: result.playrCount,
    matched: result.matched,
    nectarUpdated: result.nectarUpdated,
    unmatched: result.unmatched,
    handles: Object.fromEntries(
      Object.entries(result.byHandle).map(([handle, row]) => [
        handle,
        { sku: row.sku, price: row.price, gstRate: row.gstRate, hsn: row.hsnCode },
      ])
    ),
  }, null, 2));
  if (!result.ok) process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
