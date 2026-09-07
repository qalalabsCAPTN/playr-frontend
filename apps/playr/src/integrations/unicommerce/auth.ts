/**
 * Authentication Module for Unicommerce.
 * Manages token acquisition, caching, concurrent request locking, and refresh logic.
 */

import { getUnicommerceConfig } from './config';
import { UnicommerceLogger } from './logging';
import type { UniwareTokenResponse } from './types';

let cachedToken: string | null = null;
let tokenExpiresAt = 0;
let pendingAuthPromise: Promise<string> | null = null;

export async function getAccessToken(): Promise<string> {
  const config = getUnicommerceConfig();

  if (config.isDemoMode) {
    return 'demo-mode-token-stub';
  }

  if (cachedToken && Date.now() < tokenExpiresAt - 60000) {
    return cachedToken;
  }

  if (pendingAuthPromise) {
    return pendingAuthPromise;
  }

  pendingAuthPromise = (async () => {
    try {
      await UnicommerceLogger.info('auth.token_request', 'Requesting new Unicommerce OAuth token');

      const authUrl = new URL(`${config.apiUrl}/oauth/token`);
      authUrl.searchParams.append('grant_type', 'password');
      authUrl.searchParams.append('client_id', config.clientId);
      authUrl.searchParams.append('username', config.username);
      authUrl.searchParams.append('password', config.password);

      const response = await fetch(authUrl.toString(), {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP Error ${response.status}: ${errorText || response.statusText}`);
      }

      const data = (await response.json()) as UniwareTokenResponse;

      if (!data.access_token) {
        throw new Error('Response did not contain access_token');
      }

      cachedToken = data.access_token;
      tokenExpiresAt = Date.now() + (data.expires_in ?? 36000) * 1000;

      await UnicommerceLogger.info(
        'auth.token_success',
        `Acquired access token successfully. Expires in ${data.expires_in}s.`
      );

      return cachedToken;
    } catch (err: unknown) {
      await UnicommerceLogger.error('auth.token_failure', 'Failed to authenticate with Unicommerce', err);
      cachedToken = null;
      tokenExpiresAt = 0;
      throw err;
    } finally {
      pendingAuthPromise = null;
    }
  })();

  return pendingAuthPromise;
}

export function invalidateToken(): void {
  cachedToken = null;
  tokenExpiresAt = 0;
}
