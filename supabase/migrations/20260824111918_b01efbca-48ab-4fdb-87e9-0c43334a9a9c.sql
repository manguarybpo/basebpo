CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

CREATE OR REPLACE FUNCTION private.is_master()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT lower(coalesce((auth.jwt() ->> 'email'), '')) IN (
    'iago.carvalho1@mail.uft.edu.br','imanguary@gmail.com','manguarypessoal@gmail.com')
$$;

CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN auth.uid() IS NOT NULL AND _user_id IS DISTINCT FROM auth.uid() THEN false
    ELSE EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
  END
$$;

CREATE OR REPLACE FUNCTION private.is_approved(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT private.is_master() OR EXISTS (
    SELECT 1 FROM public.user_approvals ua WHERE ua.user_id = _user_id AND ua.status = 'approved')
$$;

CREATE OR REPLACE FUNCTION private.has_client_access(_user_id uuid, _client_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN auth.uid() IS NOT NULL AND _user_id IS DISTINCT FROM auth.uid() THEN false
    WHEN NOT private.is_approved(_user_id) THEN false
    ELSE private.has_role(_user_id, 'admin'::public.app_role)
      OR EXISTS (SELECT 1 FROM public.client_access ca WHERE ca.user_id = _user_id AND ca.client_id = _client_id)
  END
$$;

REVOKE ALL ON FUNCTION private.is_master(), private.has_role(uuid, public.app_role), private.is_approved(uuid), private.has_client_access(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_master(), private.has_role(uuid, public.app_role), private.is_approved(uuid), private.has_client_access(uuid, text) TO authenticated, service_role;

DO $do$
DECLARE
  p record;
  new_qual text; new_check text; pol_roles text;
BEGIN
  FOR p IN
    SELECT pol.schemaname AS sname, pol.tablename AS tname, pol.policyname AS pname,
           pol.cmd AS pcmd, pol.permissive AS pperm, pol.roles AS proles,
           pol.qual AS pqual, pol.with_check AS pcheck
    FROM pg_policies pol
    WHERE pol.schemaname = 'public'
      AND (coalesce(pol.qual,'') || coalesce(pol.with_check,'')) ~ '(is_master|has_role|has_client_access|is_approved)\('
  LOOP
    new_qual := regexp_replace(coalesce(p.pqual,''), '(^|[^.[:alnum:]_])(is_master|has_role|has_client_access|is_approved)\(', '\1private.\2(', 'g');
    new_check := regexp_replace(coalesce(p.pcheck,''), '(^|[^.[:alnum:]_])(is_master|has_role|has_client_access|is_approved)\(', '\1private.\2(', 'g');
    pol_roles := array_to_string(p.proles, ', ');
    EXECUTE format('DROP POLICY %I ON %I.%I', p.pname, p.sname, p.tname);
    EXECUTE format('CREATE POLICY %I ON %I.%I AS %s FOR %s TO %s %s %s',
      p.pname, p.sname, p.tname,
      CASE WHEN p.pperm = 'PERMISSIVE' THEN 'PERMISSIVE' ELSE 'RESTRICTIVE' END,
      p.pcmd, pol_roles,
      CASE WHEN coalesce(p.pqual,'') <> '' THEN 'USING (' || new_qual || ')' ELSE '' END,
      CASE WHEN coalesce(p.pcheck,'') <> '' THEN 'WITH CHECK (' || new_check || ')' ELSE '' END);
  END LOOP;
END
$do$;

DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = id OR private.has_role(auth.uid(), 'admin'::public.app_role) OR private.is_master());

DROP POLICY IF EXISTS user_roles_select_own ON public.user_roles;
CREATE POLICY user_roles_select_own ON public.user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR private.has_role(auth.uid(), 'admin'::public.app_role) OR private.is_master());

CREATE OR REPLACE FUNCTION public.list_governance_users()
RETURNS TABLE(user_id uuid, full_name text, email text, role public.app_role, status text, is_master boolean, temp_expires_at timestamptz, temp_reason text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT p.id, p.full_name, p.email,
    COALESCE(ur.role, 'cliente'::public.app_role),
    COALESCE(ua.status, 'pending'),
    lower(p.email) IN ('iago.carvalho1@mail.uft.edu.br','imanguary@gmail.com','manguarypessoal@gmail.com'),
    ua.temp_expires_at, ua.temp_reason
  FROM public.profiles p
  LEFT JOIN public.user_roles ur ON ur.user_id = p.id
  LEFT JOIN public.user_approvals ua ON ua.user_id = p.id
  WHERE private.is_master()
  ORDER BY p.email;
$$;

CREATE OR REPLACE FUNCTION public.set_user_role(_user_id uuid, _role public.app_role)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  IF NOT private.is_master() THEN RAISE EXCEPTION 'not authorized'; END IF;
  DELETE FROM public.user_roles WHERE user_id = _user_id;
  INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, _role);
END;
$$;

CREATE OR REPLACE FUNCTION public.set_user_approval(_user_id uuid, _status text, _temp_expires_at timestamptz DEFAULT NULL, _temp_reason text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  IF NOT private.is_master() THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF _status NOT IN ('pending','approved','blocked') THEN RAISE EXCEPTION 'invalid status'; END IF;
  INSERT INTO public.user_approvals (user_id, status, approved_by, approved_at, temp_expires_at, temp_reason)
  VALUES (_user_id, _status, auth.uid(), now(), _temp_expires_at, _temp_reason)
  ON CONFLICT (user_id) DO UPDATE
    SET status = EXCLUDED.status, approved_by = EXCLUDED.approved_by, approved_at = EXCLUDED.approved_at,
        temp_expires_at = EXCLUDED.temp_expires_at, temp_reason = EXCLUDED.temp_reason, updated_at = now();
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  first_user boolean;
  is_master_email boolean;
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), COALESCE(NEW.email, ''))
  ON CONFLICT (id) DO NOTHING;

  is_master_email := lower(coalesce(NEW.email, '')) IN (
    'iago.carvalho1@mail.uft.edu.br','imanguary@gmail.com','manguarypessoal@gmail.com');

  SELECT NOT EXISTS (SELECT 1 FROM public.user_roles) INTO first_user;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, CASE WHEN is_master_email OR first_user THEN 'admin'::public.app_role ELSE 'bpo'::public.app_role END)
  ON CONFLICT DO NOTHING;

  INSERT INTO public.user_approvals (user_id, status, approved_at)
  VALUES (NEW.id, CASE WHEN is_master_email THEN 'approved' ELSE 'pending' END,
          CASE WHEN is_master_email THEN now() ELSE NULL END)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP FUNCTION IF EXISTS public.has_client_access(uuid, text);
DROP FUNCTION IF EXISTS public.is_approved(uuid);
DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role);
DROP FUNCTION IF EXISTS public.is_master();