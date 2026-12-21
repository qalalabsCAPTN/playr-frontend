import { NextResponse } from 'next/server';
import {
  isLaunchCriticalReady,
  launchEnvPresence,
  validateRuntime,
} from '@/lib/env/validate';
import {
  getUnicommerceConfig,
  isUnicommerceLiveConfigured,
} from '@/integrations/unicommerce/config';
import { isChannelConnectorConfigured } from '@/lib/uniware/channel-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const runtime = validateRuntime();
  const presence = launchEnvPresence();
  const ready = isLaunchCriticalReady(presence);
  const uni = getUnicommerceConfig();
  const uniLive = isUnicommerceLiveConfigured(uni);
  const channelReady = isChannelConnectorConfigured();

  return NextResponse.json(
    {
      ok: true,
      service: 'playr',
      platform: 'playr',
      brandId: process.env.NEXT_PUBLIC_BRAND_ID || 'playr',
      timestamp: new Date().toISOString(),
      productionReady: ready,
      integrations: {
        easebuzz: presence.EASEBUZZ_MERCHANT_KEY === 'SET' && presence.EASEBUZZ_SALT === 'SET',
        database: presence.GCR_DATABASE === 'SET',
        auth: presence.GCR_AUTH === 'SET',
        nectar:
          (presence.NECTAR_CORE_API_URL === 'SET' || presence.NECTAR_API_URL === 'SET') &&
          presence.NECTAR_SIGNING_SECRET === 'SET',
        unicommerce: uniLive,
        unicommerceDetail: {
          live: uniLive,
          demoMode: uni.isDemoMode,
          apiUrl: uni.apiUrl || null,
          facilityCode: uni.facilityCode || null,
          channelCode: uni.channelCode || null,
          transportMode: uni.transportMode,
          webhookSecret: Boolean(uni.webhookSecret),
          channelConnector: channelReady,
        },
        smtp: presence.SMTP_HOST === 'SET' && presence.TRANSACTIONAL_FROM_EMAIL === 'SET',
        sentry: presence.SENTRY_DSN === 'SET',
      },
      env: presence,
      warnings: runtime.warnings.slice(0, 20),
    },
    { status: 200 }
  );
}
