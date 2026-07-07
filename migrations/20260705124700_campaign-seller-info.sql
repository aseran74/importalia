-- Información del vendedor en la campaña
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS seller_rating NUMERIC(2, 1)
    CHECK (seller_rating IS NULL OR (seller_rating >= 0 AND seller_rating <= 5)),
  ADD COLUMN IF NOT EXISTS seller_comments TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ojeador_validated BOOLEAN NOT NULL DEFAULT FALSE;
