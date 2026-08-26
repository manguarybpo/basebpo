import { defineTool } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";
import { fail, guard, limit, mapSupabaseError, ok, requireAuth } from "../result";

const TOOL = "list_clients";

export default defineTool({
  name: TOOL,
  title: "Listar clientes",
  description:
    "Lista os clientes do BPO que o usuário conectado tem permissão para ver. Retorna o envelope padrão { ok, tool, data: { clients }, meta: { count } }.",
  inputSchema: { limit },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (input, ctx) =>
    guard(TOOL, async () => {
      const unauth = requireAuth(TOOL, ctx);
      if (unauth) return unauth;

      const max = input.limit ?? 100;
      const supabase = supabaseForUser(ctx);
      const { data, error } = await supabase
        .from("clients")
        .select("id, name, doc, kind, segment, city, balance, overdue, pending_recon, health, active")
        .eq("active", true)
        .order("name")
        .limit(max);

      if (error) {
        const mapped = mapSupabaseError(error);
        return fail(TOOL, mapped.code, mapped.message, mapped.details);
      }
      const clients = data ?? [];
      return ok(TOOL, { clients }, { count: clients.length, limit: max });
    }),
});
