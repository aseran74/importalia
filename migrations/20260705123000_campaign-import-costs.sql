-- Costes de importación desglosados por unidad (€)
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS cost_logistics_eur NUMERIC(12, 2)
    CHECK (cost_logistics_eur IS NULL OR cost_logistics_eur >= 0),
  ADD COLUMN IF NOT EXISTS cost_iva_eur NUMERIC(12, 2) NOT NULL DEFAULT 0
    CHECK (cost_iva_eur >= 0),
  ADD COLUMN IF NOT EXISTS cost_aranceles_eur NUMERIC(12, 2) NOT NULL DEFAULT 0
    CHECK (cost_aranceles_eur >= 0),
  ADD COLUMN IF NOT EXISTS cost_certificaciones_eur NUMERIC(12, 2) NOT NULL DEFAULT 0
    CHECK (cost_certificaciones_eur >= 0);
