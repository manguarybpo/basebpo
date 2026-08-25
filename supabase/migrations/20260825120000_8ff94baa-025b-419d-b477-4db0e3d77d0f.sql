-- =========== PROPERTIES (Imóveis) ===========
CREATE TABLE public.properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL DEFAULT 'comercial',
  usage text NOT NULL DEFAULT 'proprio',
  city text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  area numeric NOT NULL DEFAULT 0,
  market_value numeric NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.properties TO authenticated;
GRANT ALL ON public.properties TO service_role;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
CREATE POLICY properties_select ON public.properties FOR SELECT TO authenticated USING (private.has_client_access(auth.uid(), client_id));
CREATE POLICY properties_insert ON public.properties FOR INSERT TO authenticated WITH CHECK (private.has_client_access(auth.uid(), client_id));
CREATE POLICY properties_update ON public.properties FOR UPDATE TO authenticated USING (private.has_client_access(auth.uid(), client_id)) WITH CHECK (private.has_client_access(auth.uid(), client_id));
CREATE POLICY properties_delete ON public.properties FOR DELETE TO authenticated USING (private.has_client_access(auth.uid(), client_id));
CREATE TRIGGER properties_updated_at BEFORE UPDATE ON public.properties FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX properties_client_idx ON public.properties(client_id);

-- =========== PROPERTY EXPENSES (Despesas recorrentes do imóvel) ===========
CREATE TABLE public.property_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  client_id text NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  description text NOT NULL,
  category text NOT NULL DEFAULT '',
  amount numeric NOT NULL DEFAULT 0,
  frequency text NOT NULL DEFAULT 'mensal',
  due_day integer NOT NULL DEFAULT 10,
  -- marcado quando a despesa foi rateada com terceiro (via Obrigações), pra não
  -- ser somada em paralelo à parcela própria já lançada como Lançamento/Obrigação
  is_split boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.property_expenses TO authenticated;
GRANT ALL ON public.property_expenses TO service_role;
ALTER TABLE public.property_expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY property_expenses_select ON public.property_expenses FOR SELECT TO authenticated USING (private.has_client_access(auth.uid(), client_id));
CREATE POLICY property_expenses_insert ON public.property_expenses FOR INSERT TO authenticated WITH CHECK (private.has_client_access(auth.uid(), client_id));
CREATE POLICY property_expenses_update ON public.property_expenses FOR UPDATE TO authenticated USING (private.has_client_access(auth.uid(), client_id)) WITH CHECK (private.has_client_access(auth.uid(), client_id));
CREATE POLICY property_expenses_delete ON public.property_expenses FOR DELETE TO authenticated USING (private.has_client_access(auth.uid(), client_id));
CREATE TRIGGER property_expenses_updated_at BEFORE UPDATE ON public.property_expenses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX property_expenses_client_idx ON public.property_expenses(client_id);
CREATE INDEX property_expenses_property_idx ON public.property_expenses(property_id);

-- =========== MOVABLE ASSETS (Bens móveis / maquinário) ===========
CREATE TABLE public.movable_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'Equipamento TI',
  tag text NOT NULL DEFAULT '',
  acquisition_date text NOT NULL DEFAULT '',
  value numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'ativo',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.movable_assets TO authenticated;
GRANT ALL ON public.movable_assets TO service_role;
ALTER TABLE public.movable_assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY movable_assets_select ON public.movable_assets FOR SELECT TO authenticated USING (private.has_client_access(auth.uid(), client_id));
CREATE POLICY movable_assets_insert ON public.movable_assets FOR INSERT TO authenticated WITH CHECK (private.has_client_access(auth.uid(), client_id));
CREATE POLICY movable_assets_update ON public.movable_assets FOR UPDATE TO authenticated USING (private.has_client_access(auth.uid(), client_id)) WITH CHECK (private.has_client_access(auth.uid(), client_id));
CREATE POLICY movable_assets_delete ON public.movable_assets FOR DELETE TO authenticated USING (private.has_client_access(auth.uid(), client_id));
CREATE TRIGGER movable_assets_updated_at BEFORE UPDATE ON public.movable_assets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX movable_assets_client_idx ON public.movable_assets(client_id);

-- =========== INVENTORY ITEMS (Estoque / almoxarifado) ===========
CREATE TABLE public.inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  sku text NOT NULL DEFAULT '',
  name text NOT NULL,
  category text NOT NULL DEFAULT 'Geral',
  qty numeric NOT NULL DEFAULT 0,
  min_qty numeric NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'un',
  unit_cost numeric NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.inventory_items TO authenticated;
GRANT ALL ON public.inventory_items TO service_role;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY inventory_items_select ON public.inventory_items FOR SELECT TO authenticated USING (private.has_client_access(auth.uid(), client_id));
CREATE POLICY inventory_items_insert ON public.inventory_items FOR INSERT TO authenticated WITH CHECK (private.has_client_access(auth.uid(), client_id));
CREATE POLICY inventory_items_update ON public.inventory_items FOR UPDATE TO authenticated USING (private.has_client_access(auth.uid(), client_id)) WITH CHECK (private.has_client_access(auth.uid(), client_id));
CREATE POLICY inventory_items_delete ON public.inventory_items FOR DELETE TO authenticated USING (private.has_client_access(auth.uid(), client_id));
CREATE TRIGGER inventory_items_updated_at BEFORE UPDATE ON public.inventory_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX inventory_items_client_idx ON public.inventory_items(client_id);
