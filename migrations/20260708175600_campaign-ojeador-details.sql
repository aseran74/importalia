-- Datos detallados del Ojeador que valida el producto
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS ojeador_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ojeador_location TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ojeador_rating NUMERIC(2, 1)
    CHECK (ojeador_rating IS NULL OR (ojeador_rating >= 0 AND ojeador_rating <= 5)),
  ADD COLUMN IF NOT EXISTS ojeador_comments TEXT NOT NULL DEFAULT '';
