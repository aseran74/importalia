-- Importalia / GroupBuy China — initial schema

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  avatar TEXT,
  roles TEXT[] NOT NULL DEFAULT ARRAY['buyer']::TEXT[],
  rating NUMERIC(3, 2) CHECK (rating IS NULL OR (rating >= 0 AND rating <= 5)),
  total_orders INTEGER NOT NULL DEFAULT 0 CHECK (total_orders >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT profiles_roles_valid CHECK (
    roles <@ ARRAY['buyer', 'organizer', 'admin']::TEXT[]
    AND cardinality(roles) > 0
  )
);

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.current_user_roles()
RETURNS TEXT[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT COALESCE(roles, ARRAY['buyer']::TEXT[])
  FROM public.profiles
  WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT COALESCE('admin' = ANY(public.current_user_roles()), FALSE);
$$;

CREATE OR REPLACE FUNCTION public.is_organizer()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT COALESCE(
    'organizer' = ANY(public.current_user_roles())
    OR 'admin' = ANY(public.current_user_roles()),
    FALSE
  );
$$;

CREATE POLICY "profiles_public_read"
  ON public.profiles FOR SELECT TO anon, authenticated
  USING (TRUE);

CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

GRANT SELECT ON public.profiles TO anon, authenticated;
GRANT INSERT, UPDATE ON public.profiles TO authenticated;
REVOKE UPDATE (roles, total_orders, rating) ON public.profiles FROM authenticated;
GRANT UPDATE (name, phone, avatar) ON public.profiles TO authenticated;

-- ---------------------------------------------------------------------------
-- Addresses
-- ---------------------------------------------------------------------------

CREATE TABLE public.addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  street TEXT NOT NULL,
  city TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  province TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'ES',
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX addresses_user_id_idx ON public.addresses(user_id);

CREATE TRIGGER addresses_updated_at
  BEFORE UPDATE ON public.addresses
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();

ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "addresses_owner_read"
  ON public.addresses FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "addresses_owner_insert"
  ON public.addresses FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "addresses_owner_update"
  ON public.addresses FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "addresses_owner_delete"
  ON public.addresses FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.addresses TO authenticated;

-- ---------------------------------------------------------------------------
-- Suppliers
-- ---------------------------------------------------------------------------

CREATE TABLE public.suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('aliexpress', '1688', 'alibaba', 'temu', 'direct')),
  country TEXT NOT NULL CHECK (country IN ('CN', 'TW', 'HK')),
  contact_info JSONB NOT NULL DEFAULT '{}'::JSONB,
  min_order_value NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (min_order_value >= 0),
  avg_shipping_days INTEGER NOT NULL DEFAULT 30 CHECK (avg_shipping_days > 0),
  shipping_methods JSONB NOT NULL DEFAULT '[]'::JSONB,
  rating NUMERIC(3, 2) CHECK (rating IS NULL OR (rating >= 0 AND rating <= 5)),
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX suppliers_platform_idx ON public.suppliers(platform);

CREATE TRIGGER suppliers_updated_at
  BEFORE UPDATE ON public.suppliers
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();

ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "suppliers_public_read"
  ON public.suppliers FOR SELECT TO anon, authenticated
  USING (verified_by IS NOT NULL OR public.is_admin());

CREATE POLICY "suppliers_admin_write"
  ON public.suppliers FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "suppliers_admin_update"
  ON public.suppliers FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "suppliers_admin_delete"
  ON public.suppliers FOR DELETE TO authenticated
  USING (public.is_admin());

GRANT SELECT ON public.suppliers TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.suppliers TO authenticated;

-- ---------------------------------------------------------------------------
-- Campaigns
-- ---------------------------------------------------------------------------

CREATE TABLE public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  images TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  product_url TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN (
      'electronics', 'clothing', 'home', 'beauty', 'toys',
      'sports', 'automotive', 'tools', 'food', 'other'
    )
  ),
  unit_price_eur NUMERIC(12, 2) NOT NULL CHECK (unit_price_eur > 0),
  unit_price_cny NUMERIC(12, 2) CHECK (unit_price_cny IS NULL OR unit_price_cny > 0),
  shipping_included BOOLEAN NOT NULL DEFAULT FALSE,
  customs_duty_included BOOLEAN NOT NULL DEFAULT FALSE,
  min_units INTEGER NOT NULL CHECK (min_units > 0),
  max_units INTEGER CHECK (max_units IS NULL OR max_units >= min_units),
  current_units INTEGER NOT NULL DEFAULT 0 CHECK (current_units >= 0),
  deadline TIMESTAMPTZ NOT NULL,
  estimated_delivery TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN (
      'draft', 'open', 'funded', 'ordered', 'shipped', 'in_customs',
      'distributing', 'delivered', 'cancelled', 'disputed'
    )
  ),
  organizer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  shipping_method TEXT,
  tracking_number TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX campaigns_status_idx ON public.campaigns(status);
CREATE INDEX campaigns_category_idx ON public.campaigns(category);
CREATE INDEX campaigns_organizer_id_idx ON public.campaigns(organizer_id);
CREATE INDEX campaigns_deadline_idx ON public.campaigns(deadline);
CREATE INDEX campaigns_featured_idx ON public.campaigns(featured) WHERE featured = TRUE;

CREATE TRIGGER campaigns_updated_at
  BEFORE UPDATE ON public.campaigns
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();

ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "campaigns_public_read"
  ON public.campaigns FOR SELECT TO anon, authenticated
  USING (
    status <> 'draft'
    OR organizer_id = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY "campaigns_organizer_insert"
  ON public.campaigns FOR INSERT TO authenticated
  WITH CHECK (
    organizer_id = auth.uid()
    AND (public.is_organizer() OR public.is_admin())
  );

CREATE POLICY "campaigns_organizer_update"
  ON public.campaigns FOR UPDATE TO authenticated
  USING (organizer_id = auth.uid() OR public.is_admin())
  WITH CHECK (organizer_id = auth.uid() OR public.is_admin());

CREATE POLICY "campaigns_organizer_delete"
  ON public.campaigns FOR DELETE TO authenticated
  USING (
    (organizer_id = auth.uid() AND status IN ('draft', 'open'))
    OR public.is_admin()
  );

GRANT SELECT ON public.campaigns TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.campaigns TO authenticated;
REVOKE UPDATE (current_units) ON public.campaigns FROM authenticated;

CREATE OR REPLACE FUNCTION public.owns_campaign(campaign_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.campaigns c
    WHERE c.id = campaign_id
      AND c.organizer_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------

CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price > 0),
  subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
  shipping_fee NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  total NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'confirmed', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded')
  ),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (
    payment_status IN ('unpaid', 'pending', 'paid', 'refunded')
  ),
  payment_method TEXT,
  payment_date TIMESTAMPTZ,
  shipping_address_id UUID NOT NULL REFERENCES public.addresses(id) ON DELETE RESTRICT,
  tracking_number TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX orders_campaign_id_idx ON public.orders(campaign_id);
CREATE INDEX orders_user_id_idx ON public.orders(user_id);
CREATE INDEX orders_status_idx ON public.orders(status);

CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();

CREATE OR REPLACE FUNCTION public.prepare_order()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  campaign_record public.campaigns%ROWTYPE;
  address_owner UUID;
BEGIN
  SELECT * INTO campaign_record
  FROM public.campaigns
  WHERE id = NEW.campaign_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Campaign not found';
  END IF;

  IF campaign_record.status <> 'open' THEN
    RAISE EXCEPTION 'Campaign is not open for orders';
  END IF;

  IF campaign_record.deadline <= NOW() THEN
    RAISE EXCEPTION 'Campaign deadline has passed';
  END IF;

  IF campaign_record.max_units IS NOT NULL
    AND campaign_record.current_units + NEW.quantity > campaign_record.max_units THEN
    RAISE EXCEPTION 'Campaign max units exceeded';
  END IF;

  SELECT user_id INTO address_owner
  FROM public.addresses
  WHERE id = NEW.shipping_address_id;

  IF address_owner IS DISTINCT FROM NEW.user_id THEN
    RAISE EXCEPTION 'Shipping address does not belong to user';
  END IF;

  NEW.unit_price := campaign_record.unit_price_eur;
  NEW.subtotal := NEW.quantity * NEW.unit_price;
  NEW.shipping_fee := COALESCE(NEW.shipping_fee, 0);
  NEW.total := NEW.subtotal + NEW.shipping_fee;

  RETURN NEW;
END;
$$;

CREATE TRIGGER prepare_order
  BEFORE INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.prepare_order();

CREATE OR REPLACE FUNCTION public.sync_campaign_units()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  target_campaign_id UUID;
  new_total INTEGER;
BEGIN
  IF TG_OP = 'DELETE' THEN
    target_campaign_id := OLD.campaign_id;
  ELSE
    target_campaign_id := NEW.campaign_id;
  END IF;

  SELECT COALESCE(SUM(quantity), 0)
  INTO new_total
  FROM public.orders
  WHERE campaign_id = target_campaign_id
    AND status NOT IN ('cancelled', 'refunded');

  UPDATE public.campaigns
  SET
    current_units = new_total,
    status = CASE
      WHEN status = 'open' AND new_total >= min_units THEN 'funded'
      ELSE status
    END,
    updated_at = NOW()
  WHERE id = target_campaign_id;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER sync_campaign_units
  AFTER INSERT OR UPDATE OF quantity, status OR DELETE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_campaign_units();

CREATE OR REPLACE FUNCTION public.confirm_orders_on_funded()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF NEW.status = 'funded' AND OLD.status = 'open' THEN
    UPDATE public.orders
    SET status = 'confirmed', updated_at = NOW()
    WHERE campaign_id = NEW.id
      AND status = 'pending';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER confirm_orders_on_funded
  AFTER UPDATE OF status ON public.campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.confirm_orders_on_funded();

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "orders_owner_read"
  ON public.orders FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.owns_campaign(campaign_id)
    OR public.is_admin()
  );

CREATE POLICY "orders_buyer_insert"
  ON public.orders FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "orders_participant_update"
  ON public.orders FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    OR public.owns_campaign(campaign_id)
    OR public.is_admin()
  )
  WITH CHECK (
    user_id = auth.uid()
    OR public.owns_campaign(campaign_id)
    OR public.is_admin()
  );

CREATE POLICY "orders_owner_cancel"
  ON public.orders FOR DELETE TO authenticated
  USING (
    (user_id = auth.uid() AND status = 'pending')
    OR public.is_admin()
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO authenticated;
REVOKE UPDATE (unit_price, subtotal, total) ON public.orders FROM authenticated;
