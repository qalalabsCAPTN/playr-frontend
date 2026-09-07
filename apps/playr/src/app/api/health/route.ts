import { NextResponse } from 'next/server';
import { launchEnvPresence, validateRuntime } from '@/lib/env/validate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const runtime = validateRuntime();
  const presence = launchEnvPresence();

  const ready =
    presence.AUTH_SECRET === 'SET' &&
    presence.EASEBUZZ_MERCHANT_KEY === 'SET' &&
    presence.EASEBUZZ_SALT === 'SET' &&
    presence.EASEBUZZ_ENV === 'SET' &&
    presence.NEXT_PUBLIC_BRAND_ID === 'SET' &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

  return NextResponse.json(
    {
      ok: true,
      service: 'playr',
      platform: 'playr',
      brandId: process.env.NEXT_PUBLIC_BRAND_ID || 'playr',
      timestamp: new Date().toISOString(),
      productionReady: ready,
      env: presence,
      warnings: runtime.warnings.slice(0, 20),
    },
    { status: 200 }
  );
}
