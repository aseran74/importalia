-- Campo admin para archivar campañas finalizadas
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS admin_finalized BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS campaigns_admin_finalized_idx
  ON public.campaigns(admin_finalized)
  WHERE admin_finalized = TRUE;

-- Reabrir la campaña de la moto (no debe quedar financiada con 1 unidad)
UPDATE public.campaigns
SET
  status = 'open',
  min_units = 30,
  admin_finalized = false,
  updated_at = NOW()
WHERE id = '6239720f-d467-4107-a949-876b3072e749';
