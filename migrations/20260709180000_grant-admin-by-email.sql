-- Conceder rol admin a cuentas de administración conocidas
UPDATE public.profiles
SET roles = (
  SELECT ARRAY(
    SELECT DISTINCT role
    FROM unnest(roles || ARRAY['admin']::TEXT[]) AS role
    ORDER BY role
  )
)
WHERE id IN (
  SELECT id
  FROM auth.users
  WHERE email IN ('admin@admin.com', 'alvaroserr@gmail.com')
);
