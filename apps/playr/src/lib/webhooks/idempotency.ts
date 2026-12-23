import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { logEvent } from '@/lib/logger';

/**
 * Durable webhook idempotency via integration_events (migration 00004).
 * Returns 'duplicate' if the key was already processed successfully.
 */
export async function claimWebhookEvent(params: {
  provider: string;
  eventKey: string;
  payload?: unknown;
}): Promise<'claimed' | 'duplicate' | 'unavailable'> {
  const { provider, eventKey, payload } = params;
  if (!eventKey) return 'unavailable';

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('integration_events')
      .insert({
        provider,
        event_key: eventKey,
        status: 'processing',
        payload: payload ?? {},
      })
      .select('id')
      .maybeSingle();

    if (error) {
      // Unique violation → already seen
      if (error.code === '23505' || /duplicate|unique/i.test(error.message || '')) {
        return 'duplicate';
      }
      logEvent('warn', 'webhook.idempotency.insert_failed', {
        provider,
        error: error.message,
      });
      return 'unavailable';
    }

    return data ? 'claimed' : 'unavailable';
  } catch (err) {
    logEvent('warn', 'webhook.idempotency.unavailable', {
      provider,
      error: err instanceof Error ? err.message : 'unknown',
    });
    return 'unavailable';
  }
}

export async function completeWebhookEvent(params: {
  provider: string;
  eventKey: string;
  status?: 'processed' | 'failed';
  errorMessage?: string;
}): Promise<void> {
  try {
    const admin = createAdminClient();
    await admin
      .from('integration_events')
      .update({
        status: params.status || 'processed',
        error_message: params.errorMessage || null,
        processed_at: new Date().toISOString(),
      })
      .eq('provider', params.provider)
      .eq('event_key', params.eventKey);
  } catch {
    /* non-fatal */
  }
}
