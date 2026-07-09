-- Desglose ampliado de costes y puerto de entrega
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS transport_total_eur NUMERIC(12, 2)
    CHECK (transport_total_eur IS NULL OR transport_total_eur >= 0),
  ADD COLUMN IF NOT EXISTS customs_total_eur NUMERIC(12, 2) NOT NULL DEFAULT 0
    CHECK (customs_total_eur >= 0),
  ADD COLUMN IF NOT EXISTS certifications_required BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS certifications_total_eur NUMERIC(12, 2) NOT NULL DEFAULT 0
    CHECK (certifications_total_eur >= 0),
  ADD COLUMN IF NOT EXISTS delivery_port TEXT
    CHECK (
      delivery_port IS NULL
      OR delivery_port IN (
        'algeciras',
        'valencia',
        'barcelona',
        'bilbao',
        'cartagena',
        'las_palmas'
      )
    ),
  ADD COLUMN IF NOT EXISTS container_units INTEGER
    CHECK (container_units IS NULL OR container_units > 0);
