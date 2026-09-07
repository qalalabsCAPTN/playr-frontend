/**
 * Dev-mode Supabase stub — no-op placeholder returned when env vars are missing.
 *
 * Returns empty/null for all operations so the app can boot in development
 * without a configured Supabase project. Logs one warning on first use.
 */

let warned = false;

function warnOnce(label: string) {
  if (warned) return;
  warned = true;
  console.warn(
    `[Supabase Stub:${label}] Supabase env vars not configured — ` +
      'returning empty data for all operations. ' +
      'Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, ' +
      'and SUPABASE_SERVICE_ROLE_KEY in .env for real data.'
  );
}

function stubResult(data: unknown = null) {
  return Promise.resolve({ data, error: null, count: null });
}

function createSubNode(promiseResult: Promise<unknown>): unknown {
  return new Proxy(() => {}, {
    apply() {
      return createSubNode(promiseResult);
    },
    get(_, prop) {
      if (prop === 'then' || prop === 'catch' || prop === 'finally') {
        const val = Reflect.get(promiseResult, prop);
        return typeof val === 'function' ? val.bind(promiseResult) : val;
      }
      return createSubNode(promiseResult);
    },
  });
}

/** Stub for service-role / admin client. */
export function createStubSupabase(label = 'default'): unknown {
  warnOnce(label);
  const result = stubResult(null);

  return new Proxy(
    {},
    {
      get(_, prop) {
        if (prop === 'then' || prop === 'catch' || prop === 'finally') {
          return undefined;
        }
        return createSubNode(result);
      },
    }
  );
}

/**
 * Stub whose `auth` namespace returns `{ session: null, user: null }`
 * so SSR/auth checks can safely destructure user/session.
 */
export function createStubClient(label = 'default'): unknown {
  warnOnce(label);

  const clientResult = stubResult(null);
  const authResult = stubResult({ session: null, user: null });

  return new Proxy(
    {},
    {
      get(_, prop) {
        if (prop === 'then' || prop === 'catch' || prop === 'finally') {
          return undefined;
        }
        if (prop === 'auth') {
          return createSubNode(authResult);
        }
        return createSubNode(clientResult);
      },
    }
  );
}
