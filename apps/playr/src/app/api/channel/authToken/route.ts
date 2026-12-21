import { NextResponse } from 'next/server';
import crypto from 'crypto';
import {
  getChannelPassword,
  getChannelSecret,
  getChannelUsername,
} from '@/lib/uniware/channel-auth';
import { logEvent } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Uniware custom-channel authToken handshake.
 * Exposed at /authToken, /api/channel/authToken, /api/unicommerce/authToken.
 * Credentials: UNICOMMERCE_CHANNEL_USERNAME / UNICOMMERCE_CHANNEL_PASSWORD
 * HMAC salt: UNICOMMERCE_CHANNEL_SECRET (or CHANNEL_PASSWORD / WEBHOOK_SECRET).
 */
async function handleAuth(req: Request) {
  const expectedUser = getChannelUsername();
  const expectedPass = getChannelPassword();
  const channelSecret = getChannelSecret();

  if (!expectedUser || !expectedPass || !channelSecret) {
    logEvent('error', 'channel.authToken.misconfigured', {
      hasUser: Boolean(expectedUser),
      hasPass: Boolean(expectedPass),
      hasSecret: Boolean(channelSecret),
    });
    return NextResponse.json(
      { successful: false, message: 'OWNER ACTION REQUIRED — CHANNEL CREDENTIALS' },
      { status: 503 }
    );
  }

  let body: Record<string, unknown> = {};
  try {
    if (req.method === 'GET') {
      const url = new URL(req.url);
      url.searchParams.forEach((v, k) => {
        body[k] = v;
      });
    } else {
      const ct = req.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        body = (await req.json()) as Record<string, unknown>;
      } else if (ct.includes('application/x-www-form-urlencoded') || ct.includes('multipart/form-data')) {
        const form = await req.formData();
        form.forEach((v, k) => {
          body[k] = v.toString();
        });
      } else {
        // Uniware sometimes POSTs with empty/unknown content-type + querystring
        const url = new URL(req.url);
        url.searchParams.forEach((v, k) => {
          body[k] = v;
        });
        if (Object.keys(body).length === 0) {
          try {
            body = (await req.json()) as Record<string, unknown>;
          } catch {
            /* empty body */
          }
        }
      }
    }
  } catch {
    return NextResponse.json({ successful: false, message: 'Invalid body' }, { status: 400 });
  }

  const username = String(body.username || body.userName || body.user || '');
  const password = String(body.password || body.pass || '');

  if (username !== expectedUser || password !== expectedPass) {
    logEvent('warn', 'channel.authToken.rejected', {});
    return NextResponse.json({ successful: false, message: 'Invalid credentials' }, { status: 401 });
  }

  const expiresAt = Date.now() + 60 * 60 * 1000;
  const payload = `${username}:${expiresAt}`;
  const accessToken = crypto.createHmac('sha256', channelSecret).update(payload).digest('hex');
  const token = Buffer.from(JSON.stringify({ accessToken, expiresAt, username })).toString(
    'base64url'
  );

  logEvent('info', 'channel.authToken.issued', { username });
  return NextResponse.json({
    successful: true,
    accessToken: token,
    expiresIn: 3600,
  });
}

export async function POST(req: Request) {
  return handleAuth(req);
}

export async function GET(req: Request) {
  return handleAuth(req);
}
