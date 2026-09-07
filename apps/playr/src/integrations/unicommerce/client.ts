/**
 * Unicommerce Base HTTP Client with Exponential Backoff Retry logic.
 */

import { getUnicommerceConfig } from './config';
import { getAccessToken, invalidateToken } from './auth';
import { UnicommerceLogger } from './logging';
import { backoffMs, isRetryableSoapError, soapTimeoutMs } from './retry';

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  skipAuth?: boolean;
  correlationId?: string;
  requestId?: string;
  signal?: AbortSignal;
}

const MAX_RETRIES = 3;
const INITIAL_BACKOFF_MS = 300;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const config = getUnicommerceConfig();

  if (config.isDemoMode) {
    throw new Error('Unicommerce REST client blocked: DEMO_INVENTORY_MODE=true');
  }

  const url = `${config.apiUrl}${endpoint}`;
  const method = options.method ?? 'POST';

  const correlationId =
    options.correlationId ||
    options.headers?.['x-correlation-id'] ||
    `corr_${Math.random().toString(36).slice(2, 11)}`;
  const requestId =
    options.requestId ||
    options.headers?.['x-request-id'] ||
    `req_${Math.random().toString(36).slice(2, 11)}`;

  const logMeta = {
    correlationId,
    requestId,
    apiEndpoint: endpoint,
    method,
  };

  let attempt = 0;
  const startTime = Date.now();

  while (attempt <= MAX_RETRIES) {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Facility: config.facilityCode,
        'x-correlation-id': correlationId,
        'x-request-id': requestId,
        ...options.headers,
      };

      if (!options.skipAuth) {
        const token = await getAccessToken();
        headers['Authorization'] = `bearer ${token}`;
      }

      const fetchOptions = {
        method,
        headers,
        signal: options.signal ?? AbortSignal.timeout(soapTimeoutMs()),
        ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      };

      const response = await fetch(url, fetchOptions);
      const latency = Date.now() - startTime;

      if (response.status === 401 && !options.skipAuth) {
        await UnicommerceLogger.warn(
          'client.unauthorized',
          `Access token rejected (401). Invalidating cache and retrying.`,
          'system',
          { ...logMeta, latency, httpStatus: response.status, attempt }
        );
        invalidateToken();
        attempt++;
        continue;
      }

      if (response.status === 429 || response.status >= 500) {
        const errorText = await response.text();
        const msg = `HTTP Status ${response.status}: ${errorText || response.statusText}`;

        if (attempt === MAX_RETRIES) {
          throw new Error(`Max retries reached. Final error: ${msg}`);
        }

        const delay = backoffMs(attempt, INITIAL_BACKOFF_MS);
        await UnicommerceLogger.warn(
          'client.retry',
          `Transient HTTP error. Retrying attempt ${attempt + 1}/${MAX_RETRIES} in ${Math.round(delay)}ms. Error: ${msg}`,
          'system',
          { ...logMeta, latency, httpStatus: response.status, attempt, retryDelay: delay }
        );

        await sleep(delay);
        attempt++;
        continue;
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText || response.statusText}`);
      }

      const json = (await response.json()) as Record<string, unknown>;
      const finalLatency = Date.now() - startTime;

      if (json && typeof json === 'object' && 'successful' in json && json.successful === false) {
        const errors = (json.errors as Array<{ code: string; message: string }>) || [];
        const errorMsg =
          errors.map((e) => `${e.code}: ${e.message}`).join(', ') || 'Unknown Uniware error';
        throw new Error(`[Uniware API Error] ${errorMsg}`);
      }

      await UnicommerceLogger.info(
        'client.request_success',
        `Unicommerce API request succeeded on ${method} ${endpoint}`,
        'system',
        { ...logMeta, latency: finalLatency, httpStatus: response.status, attempt }
      );

      return json as T;
    } catch (error: unknown) {
      const latency = Date.now() - startTime;
      const isNetworkError = isRetryableSoapError(error);
      const errMsg = error instanceof Error ? error.message : String(error);

      if (isNetworkError && attempt < MAX_RETRIES) {
        const delay = backoffMs(attempt, INITIAL_BACKOFF_MS);
        await UnicommerceLogger.warn(
          'client.retry_network',
          `Network issue on connection attempt ${attempt + 1}/${MAX_RETRIES}. Retrying in ${Math.round(delay)}ms. Error: ${errMsg}`,
          'system',
          { ...logMeta, latency, attempt, retryDelay: delay }
        );
        await sleep(delay);
        attempt++;
        continue;
      }

      await UnicommerceLogger.error(
        'client.request_error',
        `Unicommerce API request failed on ${method} ${endpoint}`,
        error,
        'system',
        { ...logMeta, latency, attempt }
      );
      throw error;
    }
  }

  throw new Error('Request execution failed unexpectedly');
}
