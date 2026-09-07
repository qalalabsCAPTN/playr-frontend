-- ============================================================================
-- PlayR production schema (self-contained)
-- Brand isolation: brands.slug = 'playr', sites.slug = 'playr'
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Brands / sites
CREATE TABLE IF NOT EXISTS public.brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.sites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  domain TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.brands (slug, name)
VALUES ('playr', 'playR')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.sites (brand_id, slug, name, domain)
SELECT b.id, 'playr', 'playR Storefront', 'playr.in'
FROM public.brands b WHERE b.slug = 'playr'
ON CONFLICT (slug) DO NOTHING;

-- Profiles (auth.users linked)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  first_name TEXT,
  last_name TEXT,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member','admin','super_admin')),
  wallet_balance NUMERIC NOT NULL DEFAULT 0 CHECK (wallet_balance >= 0),
  rewards_points INTEGER NOT NULL DEFAULT 0 CHECK (rewards_points >= 0),
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  tier TEXT NOT NULL DEFAULT 'bronze',
  brand_id UUID REFERENCES public.brands(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  playr_brand UUID;
BEGIN
  SELECT id INTO playr_brand FROM public.brands WHERE slug = 'playr' LIMIT 1;
  INSERT INTO public.profiles (id, email, first_name, last_name, role, brand_id)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    'member',
    playr_brand
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Catalog
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','archived')),
  image_url TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (brand_id, slug)
);

CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  title TEXT,
  size TEXT,
  color TEXT,
  price_inr NUMERIC NOT NULL CHECK (price_inr >= 0),
  compare_at_inr NUMERIC,
  gst_percent NUMERIC DEFAULT 5,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (sku)
);

CREATE TABLE IF NOT EXISTS public.inventory (
  variant_id UUID PRIMARY KEY REFERENCES public.product_variants(id) ON DELETE CASCADE,
  on_hand INTEGER NOT NULL DEFAULT 0 CHECK (on_hand >= 0),
  reserved INTEGER NOT NULL DEFAULT 0 CHECK (reserved >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (on_hand >= reserved)
);

CREATE TABLE IF NOT EXISTS public.collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (brand_id, slug)
);

CREATE TABLE IF NOT EXISTS public.collection_products (
  collection_id UUID NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (collection_id, product_id)
);

-- Cart / wishlist
CREATE TABLE IF NOT EXISTS public.carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  guest_token TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT carts_owner_chk CHECK (user_id IS NOT NULL OR guest_token IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS carts_user_brand_uidx
  ON public.carts (user_id, brand_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS carts_guest_brand_uidx
  ON public.carts (guest_token, brand_id) WHERE guest_token IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id),
  variant_id UUID NOT NULL REFERENCES public.product_variants(id),
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (cart_id, variant_id)
);

CREATE TABLE IF NOT EXISTS public.wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, brand_id)
);

CREATE TABLE IF NOT EXISTS public.wishlist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wishlist_id UUID NOT NULL REFERENCES public.wishlists(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (wishlist_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  line1 TEXT NOT NULL,
  line2 TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  phone TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'IN',
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Orders / payments
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_id TEXT NOT NULL UNIQUE,
  brand_id UUID NOT NULL REFERENCES public.brands(id),
  site_id UUID REFERENCES public.sites(id),
  user_id UUID REFERENCES public.profiles(id),
  email TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','confirmed','processing','shipped','delivered','cancelled','refunded')),
  payment_status TEXT NOT NULL DEFAULT 'awaiting_payment'
    CHECK (payment_status IN ('awaiting_payment','pending','paid','failed','cancelled','refunded')),
  mrp_subtotal NUMERIC NOT NULL DEFAULT 0,
  discount_total NUMERIC NOT NULL DEFAULT 0,
  basic_amount NUMERIC NOT NULL DEFAULT 0,
  tax_total NUMERIC NOT NULL DEFAULT 0,
  shipping_total NUMERIC NOT NULL DEFAULT 0,
  grand_total NUMERIC NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  shipping_address JSONB NOT NULL DEFAULT '{}'::jsonb,
  payment_method TEXT,
  payment_intent_id TEXT UNIQUE,
  easepay_id TEXT,
  nectar_emitted BOOLEAN NOT NULL DEFAULT false,
  unicommerce_order_code TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id),
  variant_id UUID REFERENCES public.product_variants(id),
  sku TEXT,
  title TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'easebuzz',
  txnid TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  raw JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.inventory_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id),
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  cart_id UUID REFERENCES public.carts(id) ON DELETE SET NULL,
  product_id UUID NOT NULL REFERENCES public.products(id),
  variant_id UUID NOT NULL REFERENCES public.product_variants(id),
  reserved_quantity INTEGER NOT NULL CHECK (reserved_quantity > 0),
  reservation_state TEXT NOT NULL DEFAULT 'pending'
    CHECK (reservation_state IN ('pending','held','expired','converted','released')),
  reservation_owner TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  converted_at TIMESTAMPTZ,
  released_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.nectar_outbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'playr',
  payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','sent','failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('credit','debit')),
  amount NUMERIC NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.operational_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain TEXT NOT NULL,
  action TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info',
  actor_id TEXT,
  resource_type TEXT,
  resource_id TEXT,
  message TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Atomic reserve
CREATE OR REPLACE FUNCTION public.reserve_inventory(
  p_variant_id UUID,
  p_product_id UUID,
  p_quantity INTEGER,
  p_owner TEXT,
  p_expires_at TIMESTAMPTZ,
  p_brand_id UUID,
  p_order_id UUID DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_available INTEGER;
  v_id UUID;
BEGIN
  SELECT (on_hand - reserved) INTO v_available
  FROM public.inventory
  WHERE variant_id = p_variant_id
  FOR UPDATE;

  IF v_available IS NULL OR v_available < p_quantity THEN
    RAISE EXCEPTION 'INSUFFICIENT_STOCK';
  END IF;

  UPDATE public.inventory
  SET reserved = reserved + p_quantity, updated_at = now()
  WHERE variant_id = p_variant_id;

  INSERT INTO public.inventory_reservations (
    brand_id, order_id, product_id, variant_id, reserved_quantity,
    reservation_state, reservation_owner, expires_at
  ) VALUES (
    p_brand_id, p_order_id, p_product_id, p_variant_id, p_quantity,
    'held', p_owner, p_expires_at
  ) RETURNING id INTO v_id;

  RETURN v_id;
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
    UPDATE public.inventory
    SET reserved = GREATEST(0, reserved - r.reserved_quantity), updated_at = now()
    WHERE variant_id = r.variant_id;

    UPDATE public.inventory_reservations
    SET reservation_state = 'expired', released_at = now()
    WHERE id = r.id;

    n := n + 1;
  END LOOP;
  RETURN n;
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

  UPDATE public.inventory
  SET on_hand = GREATEST(0, on_hand - r.reserved_quantity),
      reserved = GREATEST(0, reserved - r.reserved_quantity),
      updated_at = now()
  WHERE variant_id = r.variant_id;

  UPDATE public.inventory_reservations
  SET reservation_state = 'converted', converted_at = now()
  WHERE id = p_reservation_id;
END;
$$;

-- Prevent client privilege escalation on profiles
CREATE OR REPLACE FUNCTION public.protect_profile_privileges()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.role() = 'authenticated' AND auth.uid() = NEW.id THEN
    NEW.role := OLD.role;
    NEW.wallet_balance := OLD.wallet_balance;
    NEW.rewards_points := OLD.rewards_points;
    NEW.xp := OLD.xp;
    NEW.tier := OLD.tier;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile ON public.profiles;
CREATE TRIGGER trg_protect_profile
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileges();

-- RLS
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nectar_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operational_events ENABLE ROW LEVEL SECURITY;

-- Public brand/site
DROP POLICY IF EXISTS brands_public_read ON public.brands;
CREATE POLICY brands_public_read ON public.brands FOR SELECT USING (true);
DROP POLICY IF EXISTS sites_public_read ON public.sites;
CREATE POLICY sites_public_read ON public.sites FOR SELECT USING (true);

-- Profiles: own only
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles FOR SELECT USING (auth.uid() = id);
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Catalog: active PlayR only
DROP POLICY IF EXISTS products_public_active_playr ON public.products;
CREATE POLICY products_public_active_playr ON public.products FOR SELECT
  USING (
    status = 'active'
    AND brand_id = (SELECT id FROM public.brands WHERE slug = 'playr' LIMIT 1)
  );

DROP POLICY IF EXISTS variants_public_active ON public.product_variants;
CREATE POLICY variants_public_active ON public.product_variants FOR SELECT
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND p.status = 'active'
        AND p.brand_id = (SELECT id FROM public.brands WHERE slug = 'playr' LIMIT 1)
    )
  );

DROP POLICY IF EXISTS inventory_no_client ON public.inventory;
CREATE POLICY inventory_no_client ON public.inventory FOR SELECT USING (false);

DROP POLICY IF EXISTS collections_public_playr ON public.collections;
CREATE POLICY collections_public_playr ON public.collections FOR SELECT
  USING (
    is_active = true
    AND brand_id = (SELECT id FROM public.brands WHERE slug = 'playr' LIMIT 1)
  );

DROP POLICY IF EXISTS collection_products_public ON public.collection_products;
CREATE POLICY collection_products_public ON public.collection_products FOR SELECT USING (true);

-- Carts
DROP POLICY IF EXISTS carts_own ON public.carts;
CREATE POLICY carts_own ON public.carts FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS cart_items_own ON public.cart_items;
CREATE POLICY cart_items_own ON public.cart_items FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid())
  );

-- Wishlists
DROP POLICY IF EXISTS wishlists_own ON public.wishlists;
CREATE POLICY wishlists_own ON public.wishlists FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS wishlist_items_own ON public.wishlist_items;
CREATE POLICY wishlist_items_own ON public.wishlist_items FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_id AND w.user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_id AND w.user_id = auth.uid())
  );

-- Addresses / orders / wallet
DROP POLICY IF EXISTS addresses_own ON public.addresses;
CREATE POLICY addresses_own ON public.addresses FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS orders_select_own ON public.orders;
CREATE POLICY orders_select_own ON public.orders FOR SELECT USING (auth.uid() = user_id);
-- No INSERT/UPDATE for authenticated clients (service role only)

DROP POLICY IF EXISTS order_items_select_own ON public.order_items;
CREATE POLICY order_items_select_own ON public.order_items FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
  );

DROP POLICY IF EXISTS payments_select_own ON public.payments;
CREATE POLICY payments_select_own ON public.payments FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
  );

DROP POLICY IF EXISTS wallet_tx_own ON public.wallet_transactions;
CREATE POLICY wallet_tx_own ON public.wallet_transactions FOR SELECT USING (auth.uid() = user_id);

-- No client access to reservations / outbox / ops events
DROP POLICY IF EXISTS reservations_deny ON public.inventory_reservations;
CREATE POLICY reservations_deny ON public.inventory_reservations FOR SELECT USING (false);
DROP POLICY IF EXISTS outbox_deny ON public.nectar_outbox;
CREATE POLICY outbox_deny ON public.nectar_outbox FOR SELECT USING (false);
DROP POLICY IF EXISTS ops_deny ON public.operational_events;
CREATE POLICY ops_deny ON public.operational_events FOR SELECT USING (false);
