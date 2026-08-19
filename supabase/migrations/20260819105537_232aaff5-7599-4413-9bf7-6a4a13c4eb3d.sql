CREATE OR REPLACE FUNCTION public.is_master()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT lower(coalesce((auth.jwt() ->> 'email'), '')) IN (
    'iago.carvalho1@mail.uft.edu.br',
    'imanguary@gmail.com',
    'manguarypessoal@gmail.com'
  )
$$;

CREATE TABLE IF NOT EXISTS public.user_approvals (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending',
  approved_by uuid,
  approved_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_approvals TO authenticated;
GRANT ALL ON public.user_approvals TO service_role;

ALTER TABLE public.user_approvals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_approvals_select" ON public.user_approvals
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_master());

CREATE POLICY "user_approvals_insert_master" ON public.user_approvals
  FOR INSERT TO authenticated WITH CHECK (public.is_master());

CREATE POLICY "user_approvals_update_master" ON public.user_approvals
  FOR UPDATE TO authenticated USING (public.is_master()) WITH CHECK (public.is_master());

CREATE POLICY "user_approvals_delete_master" ON public.user_approvals
  FOR DELETE TO authenticated USING (public.is_master());

CREATE TRIGGER user_approvals_updated_at
  BEFORE UPDATE ON public.user_approvals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.is_approved(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.is_master() OR EXISTS (
    SELECT 1 FROM public.user_approvals ua
    WHERE ua.user_id = _user_id AND ua.status = 'approved'
  )
$$;

REVOKE EXECUTE ON FUNCTION public.is_approved(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_approved(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_approved(uuid) TO service_role;

-- usuários existentes ficam aprovados para não quebrar o acesso atual
INSERT INTO public.user_approvals (user_id, status, approved_at)
SELECT id, 'approved', now() FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- masters viram admin
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role FROM auth.users
WHERE lower(coalesce(email, '')) IN (
  'iago.carvalho1@mail.uft.edu.br','imanguary@gmail.com','manguarypessoal@gmail.com'
)
ON CONFLICT DO NOTHING;

-- somente as contas mestres administram papéis
CREATE POLICY "user_roles_insert_master" ON public.user_roles
  FOR INSERT TO authenticated WITH CHECK (public.is_master());
CREATE POLICY "user_roles_update_master" ON public.user_roles
  FOR UPDATE TO authenticated USING (public.is_master()) WITH CHECK (public.is_master());
CREATE POLICY "user_roles_delete_master" ON public.user_roles
  FOR DELETE TO authenticated USING (public.is_master());

-- acesso a cliente exige aprovação
CREATE OR REPLACE FUNCTION public.has_client_access(_user_id uuid, _client_id text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT CASE
    WHEN auth.uid() IS NOT NULL AND _user_id IS DISTINCT FROM auth.uid() THEN false
    WHEN NOT public.is_approved(_user_id) THEN false
    ELSE public.has_role(_user_id, 'admin'::public.app_role)
      OR EXISTS (SELECT 1 FROM public.client_access ca WHERE ca.user_id = _user_id AND ca.client_id = _client_id)
  END
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  first_user boolean;
  is_master_email boolean;
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), COALESCE(NEW.email, ''))
  ON CONFLICT (id) DO NOTHING;

  is_master_email := lower(coalesce(NEW.email, '')) IN (
    'iago.carvalho1@mail.uft.edu.br','imanguary@gmail.com','manguarypessoal@gmail.com'
  );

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