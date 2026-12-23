-- PlayR inventory RPC compatibility.
-- Live shared schema uses inventory.quantity / reserved_quantity.
-- Migration 00001 used on_hand / reserved and convert_reservation.
-- This file is additive: aliases + column-detecting RPCs. Safe on either schema.

-- Durable NECTAR outbox (idempotent with 00002)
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

-- Payment event log (webhook idempotency)
CREATE TABLE IF NOT EXISTS public.payment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  txnid TEXT NOT NULL UNIQUE,
  order_id UUID,
  provider TEXT NOT NULL DEFAULT 'easebuzz',
  status TEXT NOT NULL,
  amount NUMERIC,
  raw JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "payment_events_no_client" ON public.payment_events;
CREATE POLICY "payment_events_no_client"
  ON public.payment_events FOR ALL USING (false) WITH CHECK (false);

CREATE OR REPLACE FUNCTION public.playr_inventory_available(p_variant_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_on INTEGER;
  v_res INTEGER;
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'inventory' AND column_name = 'on_hand'
  ) THEN
    SELECT COALESCE(on_hand, 0), COALESCE(reserved, 0) INTO v_on, v_res
    FROM public.inventory WHERE variant_id = p_variant_id FOR UPDATE;
  ELSE
    SELECT COALESCE(quantity, 0), COALESCE(reserved_quantity, 0) INTO v_on, v_res
    FROM public.inventory WHERE variant_id = p_variant_id FOR UPDATE;
  END IF;
  IF v_on IS NULL THEN RETURN NULL; END IF;
  RETURN GREATEST(0, v_on - v_res);
END;
$$;

CREATE OR REPLACE FUNCTION public.reserve_inventory(
  p_variant_id UUID,
  p_product_id UUID,
  p_quantity INTEGER,
  p_owner TEXT,
  p_expires_at TIMESTAMPTZ,
  p_brand_id UUID DEFAULT NULL,
  p_order_id UUID DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_available INTEGER;
  v_id UUID;
  v_brand UUID;
BEGIN
  v_available := public.playr_inventory_available(p_variant_id);
  IF v_available IS NULL OR v_available < p_quantity THEN
    RAISE EXCEPTION 'INSUFFICIENT_STOCK';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'inventory' AND column_name = 'on_hand'
  ) THEN
    UPDATE public.inventory SET reserved = reserved + p_quantity, updated_at = now()
    WHERE variant_id = p_variant_id;
  ELSE
    UPDATE public.inventory SET reserved_quantity = reserved_quantity + p_quantity, updated_at = now()
    WHERE variant_id = p_variant_id;
  END IF;

  v_brand := p_brand_id;
  IF v_brand IS NULL THEN
    SELECT brand_id INTO v_brand FROM public.products WHERE id = p_product_id;
  END IF;

  INSERT INTO public.inventory_reservations (
    brand_id, order_id, product_id, variant_id, reserved_quantity,
    reservation_state, reservation_owner, expires_at
  ) VALUES (
    v_brand, p_order_id, p_product_id, p_variant_id, p_quantity,
    'held', p_owner, p_expires_at
  ) RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.convert_reservation(p_reservation_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  r public.inventory_reservations%ROWTYPE;
BEGIN
  SELECT * INTO r FROM public.inventory_reservations WHERE id = p_reservation_id FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  IF r.reservation_state NOT IN ('pending','held') THEN RETURN; END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'inventory' AND column_name = 'on_hand'
  ) THEN
    UPDATE public.inventory
    SET on_hand = GREATEST(0, on_hand - r.reserved_quantity),
        reserved = GREATEST(0, reserved - r.reserved_quantity),
        updated_at = now()
    WHERE variant_id = r.variant_id;
  ELSE
    UPDATE public.inventory
    SET quantity = GREATEST(0, quantity - r.reserved_quantity),
        reserved_quantity = GREATEST(0, reserved_quantity - r.reserved_quantity),
        updated_at = now()
    WHERE variant_id = r.variant_id;
  END IF;

  UPDATE public.inventory_reservations
  SET reservation_state = 'converted', converted_at = now()
  WHERE id = p_reservation_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.convert_inventory_reservation(p_reservation_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  PERFORM public.convert_reservation(p_reservation_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.release_expired_reservations()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  r RECORD;
  n INTEGER := 0;
BEGIN
  FOR r IN
    SELECT * FROM public.inventory_reservations
    WHERE reservation_state IN ('pending','held')
      AND expires_at < now()
    FOR UPDATE
  LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'inventory' AND column_name = 'on_hand'
    ) THEN
      UPDATE public.inventory
      SET reserved = GREATEST(0, reserved - r.reserved_quantity), updated_at = now()
      WHERE variant_id = r.variant_id;
    ELSE
      UPDATE public.inventory
      SET reserved_quantity = GREATEST(0, reserved_quantity - r.reserved_quantity), updated_at = now()
      WHERE variant_id = r.variant_id;
    END IF;

    UPDATE public.inventory_reservations
    SET reservation_state = 'expired', released_at = now()
    WHERE id = r.id;

    n := n + 1;
  END LOOP;
  RETURN n;
END;
$$;
