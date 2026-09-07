-- PlayR production additive migration (shared StreetPlayR Supabase project)
-- Apply via Supabase SQL editor. Does NOT recreate existing core tables.
-- Brand: playr | Site: playr | Platform id: playr

-- 1) Ensure PlayR site row
INSERT INTO public.sites (slug, name, domain, color, is_active)
VALUES ('playr', 'PlayR', 'playr.store', '#000000', true)
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name,
    domain = EXCLUDED.domain,
    is_active = true;

-- 2) Durable NECTAR outbox (preferred over order-notes fallback)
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

CREATE INDEX IF NOT EXISTS idx_nectar_outbox_pending
  ON public.nectar_outbox (platform, status, created_at);

ALTER TABLE public.nectar_outbox ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "nectar_outbox_no_client" ON public.nectar_outbox;
CREATE POLICY "nectar_outbox_no_client"
  ON public.nectar_outbox
  FOR ALL
  USING (false)
  WITH CHECK (false);

-- service_role bypasses RLS by default

-- 3) Profiles: clients cannot escalate role / xp / wallet
CREATE OR REPLACE FUNCTION public.playr_block_privileged_profile_updates()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() = 'authenticated' AND auth.uid() = NEW.id THEN
    NEW.role := OLD.role;
    NEW.xp := OLD.xp;
    NEW.lifetime_xp := OLD.lifetime_xp;
    NEW.sprr_balance := OLD.sprr_balance;
    NEW.tier := OLD.tier;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_playr_block_privileged_profile_updates ON public.profiles;
CREATE TRIGGER trg_playr_block_privileged_profile_updates
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.playr_block_privileged_profile_updates();

-- 4) Orders: authenticated users read only own rows (write via service role only)
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "playr_orders_select_own" ON public.orders;
CREATE POLICY "playr_orders_select_own"
  ON public.orders FOR SELECT
  USING (auth.uid() = customer_id);

DROP POLICY IF EXISTS "playr_orders_no_client_write" ON public.orders;
CREATE POLICY "playr_orders_no_client_write"
  ON public.orders FOR INSERT
  WITH CHECK (false);

DROP POLICY IF EXISTS "playr_orders_no_client_update" ON public.orders;
CREATE POLICY "playr_orders_no_client_update"
  ON public.orders FOR UPDATE
  USING (false);

-- 5) Carts: own rows only
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "playr_carts_select_own" ON public.carts;
CREATE POLICY "playr_carts_select_own"
  ON public.carts FOR SELECT
  USING (auth.uid() = customer_id);

DROP POLICY IF EXISTS "playr_carts_insert_own" ON public.carts;
CREATE POLICY "playr_carts_insert_own"
  ON public.carts FOR INSERT
  WITH CHECK (auth.uid() = customer_id);

DROP POLICY IF EXISTS "playr_carts_update_own" ON public.carts;
CREATE POLICY "playr_carts_update_own"
  ON public.carts FOR UPDATE
  USING (auth.uid() = customer_id);

DROP POLICY IF EXISTS "playr_carts_delete_own" ON public.carts;
CREATE POLICY "playr_carts_delete_own"
  ON public.carts FOR DELETE
  USING (auth.uid() = customer_id);

-- 6) Public catalog read: active products only (existing policies may already cover this)
-- Verify brand isolation in application queries (brand_id = playr).
