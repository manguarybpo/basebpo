ALTER TABLE public.obligations
  ADD COLUMN IF NOT EXISTS client_approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS client_approved_by uuid;

CREATE OR REPLACE FUNCTION public.am_i_master()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT private.is_master();
$$;

REVOKE ALL ON FUNCTION public.am_i_master() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.am_i_master() TO authenticated;