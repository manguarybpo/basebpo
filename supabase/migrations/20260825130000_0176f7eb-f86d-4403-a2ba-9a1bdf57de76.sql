-- =========== BOLETOS ===========
CREATE TABLE public.boletos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  bank text NOT NULL DEFAULT '',
  payee text NOT NULL,
  digitable text NOT NULL DEFAULT '',
  due date,
  amount numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'a_pagar',
  file text,
  property_name text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.boletos TO authenticated;
GRANT ALL ON public.boletos TO service_role;
ALTER TABLE public.boletos ENABLE ROW LEVEL SECURITY;
CREATE POLICY boletos_select ON public.boletos FOR SELECT TO authenticated USING (private.has_client_access(auth.uid(), client_id));
CREATE POLICY boletos_insert ON public.boletos FOR INSERT TO authenticated WITH CHECK (private.has_client_access(auth.uid(), client_id));
CREATE POLICY boletos_update ON public.boletos FOR UPDATE TO authenticated USING (private.has_client_access(auth.uid(), client_id)) WITH CHECK (private.has_client_access(auth.uid(), client_id));
CREATE POLICY boletos_delete ON public.boletos FOR DELETE TO authenticated USING (private.has_client_access(auth.uid(), client_id));
CREATE TRIGGER boletos_updated_at BEFORE UPDATE ON public.boletos FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX boletos_client_idx ON public.boletos(client_id);
