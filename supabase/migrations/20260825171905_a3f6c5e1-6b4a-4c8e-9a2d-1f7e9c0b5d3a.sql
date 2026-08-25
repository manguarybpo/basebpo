-- =========== ACCESS REQUESTS (Solicitações de acesso — tela pública "Solicitar Acesso") ===========
-- Preenchido por visitantes SEM conta (formulário público em /auth), revisado pelo Mestre em /permissoes.
CREATE TABLE public.access_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  role_requested text NOT NULL DEFAULT 'bpo',
  documents jsonb NOT NULL DEFAULT '[]'::jsonb,
  checklist jsonb NOT NULL DEFAULT '{"docValidated":false,"ndaSigned":false,"companyLinkVerified":false,"trainingCompleted":false}'::jsonb,
  status text NOT NULL DEFAULT 'pendente',
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Envio público: qualquer visitante (autenticado ou não) pode registrar uma solicitação.
GRANT INSERT ON public.access_requests TO anon, authenticated;
-- Revisão: apenas contas autenticadas conseguem ler/atualizar — RLS abaixo restringe ao Mestre.
GRANT SELECT, UPDATE ON public.access_requests TO authenticated;
GRANT ALL ON public.access_requests TO service_role;

ALTER TABLE public.access_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY access_requests_insert_public ON public.access_requests
  FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY access_requests_select_master ON public.access_requests
  FOR SELECT TO authenticated USING (private.is_master());

CREATE POLICY access_requests_update_master ON public.access_requests
  FOR UPDATE TO authenticated USING (private.is_master()) WITH CHECK (private.is_master());

CREATE TRIGGER access_requests_updated_at BEFORE UPDATE ON public.access_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
