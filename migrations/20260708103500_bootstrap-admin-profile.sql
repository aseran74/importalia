-- Perfil administrador inicial de Importalia
UPDATE public.profiles
SET roles = (
  SELECT ARRAY(
    SELECT DISTINCT role
    FROM unnest(roles || ARRAY['admin']::TEXT[]) AS role
    ORDER BY role
  )
)
WHERE id = 'dc7d5043-28f7-4220-9f73-29a2a3f8325e';
