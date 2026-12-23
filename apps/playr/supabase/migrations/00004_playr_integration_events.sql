-- PlayR webhook / channel idempotency + Easebuzz payment_events compatibility.
-- Additive only. Safe to re-run.

-- Durable integration event log (UniCommerce webhooks, channel inventory, etc.)
CREATE TABLE IF NOT EXISTS public.integration_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  event_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'processing'
    CHECK (status IN ('processing', 'processed', 'failed')),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  error_message TEXT,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (provider, event_key)
);

ALTER TABLE public.integration_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "integration_events_no_client" ON public.integration_events;
CREATE POLICY "integration_events_no_client"
  ON public.integration_events FOR ALL USING (false) WITH CHECK (false);

CREATE INDEX IF NOT EXISTS integration_events_provider_created_idx
  ON public.integration_events (provider, created_at DESC);

-- Easebuzz payment_events: if a Stripe-shaped table already exists without txnid,
-- add a parallel playr_payment_events table used by the Easebuzz webhook upsert.
CREATE TABLE IF NOT EXISTS public.playr_payment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  txnid TEXT NOT NULL UNIQUE,
  order_id UUID,
  provider TEXT NOT NULL DEFAULT 'easebuzz',
  status TEXT NOT NULL,
  amount NUMERIC,
  raw JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.playr_payment_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "playr_payment_events_no_client" ON public.playr_payment_events;
CREATE POLICY "playr_payment_events_no_client"
  ON public.playr_payment_events FOR ALL USING (false) WITH CHECK (false);

-- Ensure nectar_outbox exists for PostgREST (idempotent with 00002/00003)
CREATE TABLE IF NOT EXISTS public.nectar_outbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'playr',
  payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sent', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.nectar_outbox ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "nectar_outbox_no_client" ON public.nectar_outbox;
CREATE POLICY "nectar_outbox_no_client"
  ON public.nectar_outbox FOR ALL USING (false) WITH CHECK (false);

COMMENT ON TABLE public.integration_events IS 'PlayR webhook/channel idempotency — service role only';
COMMENT ON TABLE public.playr_payment_events IS 'PlayR Easebuzz payment events (txnid unique) — service role only';
