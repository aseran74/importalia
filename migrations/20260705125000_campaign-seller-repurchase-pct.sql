-- Ratio de recompra del vendedor (%)
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS seller_repurchase_pct NUMERIC(5, 2)
    CHECK (
      seller_repurchase_pct IS NULL
      OR (seller_repurchase_pct >= 0 AND seller_repurchase_pct <= 100)
    );
