ALTER TABLE public.user_approvals
  ADD COLUMN IF NOT EXISTS temp_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS temp_reason text;

CREATE TABLE IF NOT EXISTS public.governance_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_email text NOT NULL,
  target_email text NOT NULL,
  action text NOT NULL,
  details text NOT NULL DEFAULT '',
  justification text,
  valid_until text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.governance_audit_logs TO authenticated;
GRANT ALL ON public.governance_audit_logs TO service_role;

ALTER TABLE public.governance_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "masters read audit logs" ON public.governance_audit_logs;
CREATE POLICY "masters read audit logs" ON public.governance_audit_logs
  FOR SELECT TO authenticated USING (public.is_master());

DROP POLICY IF EXISTS "masters write audit logs" ON public.governance_audit_logs;
CREATE POLICY "masters write audit logs" ON public.governance_audit_logs
  FOR INSERT TO authenticated WITH CHECK (public.is_master());

CREATE OR REPLACE FUNCTION public.list_governance_users()
RETURNS TABLE (
  user_id uuid,
  full_name text,
  email text,
  role public.app_role,
  status text,
  is_master boolean,
  temp_expires_at timestamptz,
  temp_reason text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id,
    p.full_name,
    p.email,
    COALESCE(ur.role, 'cliente'::public.app_role),
    COALESCE(ua.status, 'pending'),
    lower(p.email) IN ('iago.carvalho1@mail.uft.edu.br','imanguary@gmail.com','manguarypessoal@gmail.com'),
    ua.temp_expires_at,
    ua.temp_reason
  FROM public.profiles p
  LEFT JOIN public.user_roles ur ON ur.user_id = p.id
  LEFT JOIN public.user_approvals ua ON ua.user_id = p.id
  WHERE public.is_master()
  ORDER BY p.email;
$$;

REVOKE EXECUTE ON FUNCTION public.list_governance_users() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_governance_users() TO authenticated;

CREATE OR REPLACE FUNCTION public.set_user_role(_user_id uuid, _role public.app_role)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_master() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  DELETE FROM public.user_roles WHERE user_id = _user_id;
  INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, _role);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_user_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_user_role(uuid, public.app_role) TO authenticated;

CREATE OR REPLACE FUNCTION public.set_user_approval(
  _user_id uuid,
  _status text,
  _temp_expires_at timestamptz DEFAULT NULL,
  _temp_reason text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_master() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  IF _status NOT IN ('pending','approved','blocked') THEN
    RAISE EXCEPTION 'invalid status';
  END IF;
  INSERT INTO public.user_approvals (user_id, status, approved_by, approved_at, temp_expires_at, temp_reason)
  VALUES (_user_id, _status, auth.uid(), now(), _temp_expires_at, _temp_reason)
  ON CONFLICT (user_id) DO UPDATE
    SET status = EXCLUDED.status,
        approved_by = EXCLUDED.approved_by,
        approved_at = EXCLUDED.approved_at,
        temp_expires_at = EXCLUDED.temp_expires_at,
        temp_reason = EXCLUDED.temp_reason,
        updated_at = now();
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_user_approval(uuid, text, timestamptz, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_user_approval(uuid, text, timestamptz, text) TO authenticated;