CREATE OR REPLACE FUNCTION public.is_master()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT lower(coalesce((auth.jwt() ->> 'email'), '')) = 'iago.carvalho1@mail.uft.edu.br'
$$;

REVOKE EXECUTE ON FUNCTION public.is_master() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_master() TO authenticated, service_role;

DROP POLICY IF EXISTS client_access_insert_admin ON public.client_access;
DROP POLICY IF EXISTS client_access_delete_admin ON public.client_access;

CREATE POLICY client_access_insert_master ON public.client_access
  FOR INSERT TO authenticated
  WITH CHECK (public.is_master());

CREATE POLICY client_access_delete_master ON public.client_access
  FOR DELETE TO authenticated
  USING (public.is_master());