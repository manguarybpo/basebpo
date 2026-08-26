import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listClients from "./tools/list-clients";
import listObligations from "./tools/list-obligations";
import createObligation from "./tools/create-obligation";
import listEntries from "./tools/list-entries";

const projectRef = import.meta.env['VITE_SUPABASE_PROJECT_ID'] ?? "project-ref-unset";

export default defineMcp({
  name: "agroflow-pro",
  title: "AgroFlow Pro",
  version: "0.1.0",
  instructions:
    "Ferramentas do AgroFlow Pro (BPO financeiro). Use `list_clients` para descobrir os clientes disponíveis, " +
    "`list_obligations` para prazos e obrigações, `list_financial_entries` para contas a pagar/receber e " +
    "`create_obligation` para registrar uma nova obrigação. Todas as consultas respeitam as permissões do usuário conectado.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listClients, listObligations, listEntries, createObligation] as unknown as Parameters<
    typeof defineMcp
  >[0]["tools"],
});
