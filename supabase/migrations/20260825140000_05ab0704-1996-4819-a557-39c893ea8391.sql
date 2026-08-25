CREATE OR REPLACE FUNCTION public.am_i_master()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT private.is_master();
$$;

REVOKE EXECUTE ON FUNCTION public.am_i_master() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.am_i_master() TO authenticated;
