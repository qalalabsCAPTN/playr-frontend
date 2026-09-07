/**
 * Thin Sentry wrapper — no-ops until SENTRY_DSN is set.
 * Avoid capturing secrets / PII beyond safe tags.
 */

type CaptureContext = {
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
};

let initialized = false;

export function initSentry(): void {
  if (initialized) return;
  const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return;
  initialized = true;
  // Lazy — full @sentry/nextjs wiring when package present
  logSafe('sentry.init', { hasDsn: true });
}

export function captureException(err: unknown, ctx?: CaptureContext): void {
  initSentry();
  const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;
  const message = err instanceof Error ? err.message : String(err);

  if (!dsn) {
    logSafe('sentry.skipped_no_dsn', { message: message.slice(0, 200), tags: ctx?.tags });
    return;
  }

  // Prefer official SDK when installed
  void import('@sentry/nextjs')
    .then((Sentry) => {
      Sentry.captureException(err, {
        tags: ctx?.tags,
        extra: sanitizeExtra(ctx?.extra),
      });
    })
    .catch(() => {
      logSafe('sentry.sdk_missing', { message: message.slice(0, 200), tags: ctx?.tags });
    });
}

function sanitizeExtra(extra?: Record<string, unknown>) {
  if (!extra) return undefined;
  const blocked = /password|secret|salt|key|token|authorization|cookie/i;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(extra)) {
    if (blocked.test(k)) continue;
    out[k] = typeof v === 'string' ? v.slice(0, 500) : v;
  }
  return out;
}

function logSafe(event: string, data: Record<string, unknown>) {
  try {
    console.info(JSON.stringify({ level: 'info', event, ...data, ts: new Date().toISOString() }));
  } catch {
    /* ignore */
  }
}

const Sentry = { initSentry, captureException };
export default Sentry;
