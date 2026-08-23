-- =========== PARTIES ===========
CREATE TABLE public.parties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'cliente',
  kind text NOT NULL DEFAULT 'PJ',
  name text NOT NULL,
  trade_name text NOT NULL DEFAULT '',
  doc text NOT NULL DEFAULT '',
  ie text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  photo text NOT NULL DEFAULT '',
  address jsonb NOT NULL DEFAULT '{}'::jsonb,
  active boolean NOT NULL DEFAULT true,
  note text NOT NULL DEFAULT '',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.parties TO authenticated;
GRANT ALL ON public.parties TO service_role;
ALTER TABLE public.parties ENABLE ROW LEVEL SECURITY;
CREATE POLICY parties_select ON public.parties FOR SELECT TO authenticated USING (public.has_client_access(auth.uid(), client_id));
CREATE POLICY parties_insert ON public.parties FOR INSERT TO authenticated WITH CHECK (public.has_client_access(auth.uid(), client_id));
CREATE POLICY parties_update ON public.parties FOR UPDATE TO authenticated USING (public.has_client_access(auth.uid(), client_id)) WITH CHECK (public.has_client_access(auth.uid(), client_id));
CREATE POLICY parties_delete ON public.parties FOR DELETE TO authenticated USING (public.has_client_access(auth.uid(), client_id));
CREATE TRIGGER parties_updated_at BEFORE UPDATE ON public.parties FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX parties_client_idx ON public.parties(client_id);

-- =========== CATEGORIES ===========
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  code text NOT NULL DEFAULT '',
  name text NOT NULL,
  type text NOT NULL DEFAULT 'despesa',
  group_name text NOT NULL DEFAULT '',
  parent text NOT NULL DEFAULT '',
  dre_line text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY categories_select ON public.categories FOR SELECT TO authenticated USING (public.has_client_access(auth.uid(), client_id));
CREATE POLICY categories_insert ON public.categories FOR INSERT TO authenticated WITH CHECK (public.has_client_access(auth.uid(), client_id));
CREATE POLICY categories_update ON public.categories FOR UPDATE TO authenticated USING (public.has_client_access(auth.uid(), client_id)) WITH CHECK (public.has_client_access(auth.uid(), client_id));
CREATE POLICY categories_delete ON public.categories FOR DELETE TO authenticated USING (public.has_client_access(auth.uid(), client_id));
CREATE TRIGGER categories_updated_at BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX categories_client_idx ON public.categories(client_id);

-- =========== COST CENTERS ===========
CREATE TABLE public.cost_centers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  code text NOT NULL DEFAULT '',
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'produtivo',
  hectares numeric NOT NULL DEFAULT 0,
  criteria text NOT NULL DEFAULT 'direto',
  active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cost_centers TO authenticated;
GRANT ALL ON public.cost_centers TO service_role;
ALTER TABLE public.cost_centers ENABLE ROW LEVEL SECURITY;
CREATE POLICY cost_centers_select ON public.cost_centers FOR SELECT TO authenticated USING (public.has_client_access(auth.uid(), client_id));
CREATE POLICY cost_centers_insert ON public.cost_centers FOR INSERT TO authenticated WITH CHECK (public.has_client_access(auth.uid(), client_id));
CREATE POLICY cost_centers_update ON public.cost_centers FOR UPDATE TO authenticated USING (public.has_client_access(auth.uid(), client_id)) WITH CHECK (public.has_client_access(auth.uid(), client_id));
CREATE POLICY cost_centers_delete ON public.cost_centers FOR DELETE TO authenticated USING (public.has_client_access(auth.uid(), client_id));
CREATE TRIGGER cost_centers_updated_at BEFORE UPDATE ON public.cost_centers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX cost_centers_client_idx ON public.cost_centers(client_id);

-- =========== TASKS ===========
CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  title text NOT NULL,
  column_id text NOT NULL DEFAULT 'backlog',
  due date,
  owner text NOT NULL DEFAULT '',
  priority text NOT NULL DEFAULT 'media',
  tag text NOT NULL DEFAULT '',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT ALL ON public.tasks TO service_role;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY tasks_select ON public.tasks FOR SELECT TO authenticated USING (public.has_client_access(auth.uid(), client_id));
CREATE POLICY tasks_insert ON public.tasks FOR INSERT TO authenticated WITH CHECK (public.has_client_access(auth.uid(), client_id));
CREATE POLICY tasks_update ON public.tasks FOR UPDATE TO authenticated USING (public.has_client_access(auth.uid(), client_id)) WITH CHECK (public.has_client_access(auth.uid(), client_id));
CREATE POLICY tasks_delete ON public.tasks FOR DELETE TO authenticated USING (public.has_client_access(auth.uid(), client_id));
CREATE TRIGGER tasks_updated_at BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX tasks_client_idx ON public.tasks(client_id);

-- =========== BANK ACCOUNTS ===========
CREATE TABLE public.bank_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  bank_name text NOT NULL,
  type text NOT NULL DEFAULT 'corrente',
  code text NOT NULL DEFAULT '000',
  agency text NOT NULL DEFAULT '',
  account text NOT NULL DEFAULT '',
  initial_balance numeric NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bank_accounts TO authenticated;
GRANT ALL ON public.bank_accounts TO service_role;
ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY bank_accounts_select ON public.bank_accounts FOR SELECT TO authenticated USING (public.has_client_access(auth.uid(), client_id));
CREATE POLICY bank_accounts_insert ON public.bank_accounts FOR INSERT TO authenticated WITH CHECK (public.has_client_access(auth.uid(), client_id));
CREATE POLICY bank_accounts_update ON public.bank_accounts FOR UPDATE TO authenticated USING (public.has_client_access(auth.uid(), client_id)) WITH CHECK (public.has_client_access(auth.uid(), client_id));
CREATE POLICY bank_accounts_delete ON public.bank_accounts FOR DELETE TO authenticated USING (public.has_client_access(auth.uid(), client_id));
CREATE TRIGGER bank_accounts_updated_at BEFORE UPDATE ON public.bank_accounts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX bank_accounts_client_idx ON public.bank_accounts(client_id);

-- =========== FINANCIAL ENTRIES ===========
CREATE TABLE public.financial_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'pagar',
  description text NOT NULL,
  counterparty text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT '',
  cost_center text NOT NULL DEFAULT 'Geral',
  due date,
  amount numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pendente',
  is_reconciled boolean NOT NULL DEFAULT false,
  reconciled_account text,
  reconciled_date date,
  account_id uuid REFERENCES public.bank_accounts(id) ON DELETE SET NULL,
  receipts jsonb NOT NULL DEFAULT '[]'::jsonb,
  attachment text,
  installment text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.financial_entries TO authenticated;
GRANT ALL ON public.financial_entries TO service_role;
ALTER TABLE public.financial_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY financial_entries_select ON public.financial_entries FOR SELECT TO authenticated USING (public.has_client_access(auth.uid(), client_id));
CREATE POLICY financial_entries_insert ON public.financial_entries FOR INSERT TO authenticated WITH CHECK (public.has_client_access(auth.uid(), client_id));
CREATE POLICY financial_entries_update ON public.financial_entries FOR UPDATE TO authenticated USING (public.has_client_access(auth.uid(), client_id)) WITH CHECK (public.has_client_access(auth.uid(), client_id));
CREATE POLICY financial_entries_delete ON public.financial_entries FOR DELETE TO authenticated USING (public.has_client_access(auth.uid(), client_id));
CREATE TRIGGER financial_entries_updated_at BEFORE UPDATE ON public.financial_entries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX financial_entries_client_idx ON public.financial_entries(client_id);