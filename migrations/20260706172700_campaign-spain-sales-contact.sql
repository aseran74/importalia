-- Contacto del responsable de ventas para el mercado español
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS spain_sales_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS spain_sales_phone TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS spain_sales_email TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS spain_sales_whatsapp TEXT NOT NULL DEFAULT '';
