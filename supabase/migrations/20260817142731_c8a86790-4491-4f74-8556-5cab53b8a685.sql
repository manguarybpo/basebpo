CREATE TABLE public.clients (
  id text PRIMARY KEY,
  name text NOT NULL,
  doc text NOT NULL DEFAULT '',
  kind text NOT NULL DEFAULT 'PJ',
  segment text NOT NULL DEFAULT 'servicos',
  city text NOT NULL DEFAULT '',
  balance numeric NOT NULL DEFAULT 0,
  pending_recon integer NOT NULL DEFAULT 0,
  due_today integer NOT NULL DEFAULT 0,
  overdue integer NOT NULL DEFAULT 0,
  health text NOT NULL DEFAULT 'ok',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.client_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id text NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, client_id)
);

CREATE OR REPLACE FUNCTION public.has_client_access(_user_id uuid, _client_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(_user_id, 'admin'::public.app_role)
     OR EXISTS (SELECT 1 FROM public.client_access ca WHERE ca.user_id = _user_id AND ca.client_id = _client_id)
$$;

CREATE TABLE public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  arquivo text NOT NULL,
  tipo text NOT NULL DEFAULT 'outro',
  emissor text NOT NULL DEFAULT '',
  documento text NOT NULL DEFAULT '',
  valor numeric NOT NULL DEFAULT 0,
  vencimento date,
  competencia text NOT NULL DEFAULT '',
  categoria text NOT NULL DEFAULT '',
  linha_digitavel text NOT NULL DEFAULT '',
  resumo text NOT NULL DEFAULT '',
  confianca numeric NOT NULL DEFAULT 0,
  enviado boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.obligations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'Fornecedor',
  competence text NOT NULL DEFAULT '',
  due date NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pendente',
  responsible text NOT NULL DEFAULT '',
  visible_to_client boolean NOT NULL DEFAULT true,
  docs jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.clients TO authenticated;
GRANT ALL ON public.clients TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_access TO authenticated;
GRANT ALL ON public.client_access TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.documents TO authenticated;
GRANT ALL ON public.documents TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.obligations TO authenticated;
GRANT ALL ON public.obligations TO service_role;

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.obligations ENABLE ROW LEVEL SECURITY;

CREATE POLICY clients_select ON public.clients FOR SELECT TO authenticated
  USING (public.has_client_access(auth.uid(), id));
CREATE POLICY clients_insert_admin ON public.clients FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY clients_update_admin ON public.clients FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY clients_delete_admin ON public.clients FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY client_access_select ON public.client_access FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY client_access_insert_admin ON public.client_access FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY client_access_delete_admin ON public.client_access FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY documents_select ON public.documents FOR SELECT TO authenticated
  USING (public.has_client_access(auth.uid(), client_id));
CREATE POLICY documents_insert ON public.documents FOR INSERT TO authenticated
  WITH CHECK (public.has_client_access(auth.uid(), client_id) AND created_by = auth.uid());
CREATE POLICY documents_update ON public.documents FOR UPDATE TO authenticated
  USING (public.has_client_access(auth.uid(), client_id))
  WITH CHECK (public.has_client_access(auth.uid(), client_id));
CREATE POLICY documents_delete ON public.documents FOR DELETE TO authenticated
  USING (public.has_client_access(auth.uid(), client_id));

CREATE POLICY obligations_select ON public.obligations FOR SELECT TO authenticated
  USING (public.has_client_access(auth.uid(), client_id));
CREATE POLICY obligations_insert ON public.obligations FOR INSERT TO authenticated
  WITH CHECK (public.has_client_access(auth.uid(), client_id));
CREATE POLICY obligations_update ON public.obligations FOR UPDATE TO authenticated
  USING (public.has_client_access(auth.uid(), client_id))
  WITH CHECK (public.has_client_access(auth.uid(), client_id));
CREATE POLICY obligations_delete ON public.obligations FOR DELETE TO authenticated
  USING (public.has_client_access(auth.uid(), client_id));

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER clients_updated_at BEFORE UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER documents_updated_at BEFORE UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER obligations_updated_at BEFORE UPDATE ON public.obligations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.clients (id, name, doc, kind, segment, city, balance, pending_recon, due_today, overdue, health) VALUES
  ('faz-santa-rita','Fazenda Santa Rita','12.345.678/0001-90','RURAL','agro','Rio Verde / GO',1284500,12,3,1,'atencao'),
  ('agro-coop-cerrado','Coop. Agro Cerrado','98.765.432/0001-11','RURAL','agro','Luís Eduardo Magalhães / BA',3410200,4,1,0,'ok'),
  ('prod-jm-oliveira','João M. Oliveira (Produtor)','123.456.789-00','PF','agro','Sorriso / MT',187430,21,5,4,'critico'),
  ('veterinaria-campo','Veterinária Campo Ltda','45.222.111/0001-08','PJ','saude','Uberaba / MG',96210,2,0,0,'ok'),
  ('mercantil-boa-praca','Mercantil Boa Praça Ltda','22.784.116/0001-45','PJ','comercio','Goiânia / GO',428900,7,2,1,'atencao'),
  ('ana-farias-design','Ana Beatriz Farias (MEI)','987.654.321-00','PF','servicos','Palmas / TO',38750,3,1,0,'ok'),
  ('metalur-tocantins','Metalúrgica Tocantins S/A','31.900.554/0001-12','PJ','industria','Araguaína / TO',1875300,9,4,2,'critico');

INSERT INTO public.obligations (client_id, title, category, competence, due, amount, status, responsible, visible_to_client, docs) VALUES
  ('faz-santa-rita','ITR — parcela 8','Tributo','08/2026','2026-08-28',6120.4,'pendente','Marina Souza',true,'[{"name":"guia-itr-08.pdf","kind":"guia"}]'),
  ('faz-santa-rita','Fornecedor AgroInsumos — NF 1192','Fornecedor','08/2026','2026-08-12',218400,'atrasado','Marina Souza',true,'[{"name":"boleto-agroinsumos.pdf","kind":"boleto"},{"name":"nf-1192.pdf","kind":"nf"}]'),
  ('faz-santa-rita','Folha de pagamento — agosto','Folha','08/2026','2026-09-05',78000,'aprovado','Iago Pereira',false,'[]'),
  ('mercantil-boa-praca','Simples Nacional (DAS)','Tributo','07/2026','2026-08-20',21430.9,'pendente','Marina Souza',true,'[{"name":"das-072026.pdf","kind":"guia"}]'),
  ('mercantil-boa-praca','Aluguel loja Centro','Fornecedor','08/2026','2026-08-18',18500,'aprovado','Marina Souza',true,'[{"name":"boleto-locacao.pdf","kind":"boleto"}]'),
  ('ana-farias-design','ISS sobre NFS-e 118','Tributo','08/2026','2026-08-20',390,'pendente','Marina Souza',true,'[{"name":"boleto-iss.pdf","kind":"boleto"},{"name":"nfse-118.pdf","kind":"nf"}]'),
  ('metalur-tocantins','Energisa — unidade fabril','Taxa','08/2026','2026-08-11',88900,'atrasado','Iago Pereira',true,'[{"name":"boleto-energisa.pdf","kind":"boleto"}]'),
  ('metalur-tocantins','Siderúrgica Vale Norte — NF 44120','Fornecedor','08/2026','2026-08-19',640000,'pendente','Iago Pereira',true,'[{"name":"boleto-side.pdf","kind":"boleto"},{"name":"nf-44120.pdf","kind":"nf"}]'),
  ('prod-jm-oliveira','Custeio BB — parcela 4/8','Financiamento','08/2026','2026-08-17',152000,'aprovado','Marina Souza',true,'[{"name":"boleto-custeio.pdf","kind":"boleto"}]'),
  ('veterinaria-campo','Aluguel clínica','Fornecedor','08/2026','2026-08-17',8600,'pago','Marina Souza',true,'[{"name":"boleto-aluguel.pdf","kind":"boleto"}]');

INSERT INTO public.client_access (user_id, client_id)
SELECT u.id, c.client_id
FROM auth.users u
JOIN (VALUES
  ('marina@bpoflow.com.br','faz-santa-rita'),
  ('marina@bpoflow.com.br','prod-jm-oliveira'),
  ('marina@bpoflow.com.br','mercantil-boa-praca'),
  ('marina@bpoflow.com.br','ana-farias-design'),
  ('joao@fazendasrita.com.br','prod-jm-oliveira'),
  ('financeiro@boapraca.com.br','mercantil-boa-praca'),
  ('ana@anafarias.design','ana-farias-design')
) AS c(email, client_id) ON lower(u.email) = c.email
ON CONFLICT DO NOTHING;