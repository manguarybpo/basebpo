import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_financial_entries",
  title: "Listar lançamentos financeiros",
  description:
    "Lista lançamentos financeiros (contas a pagar e a receber) de um cliente, com filtros opcionais de tipo, status e conciliação.",
  inputSchema: {
    clientId: z.string().describe("ID do cliente."),
    type: z.enum(["pagar", "receber"]).optional().describe("Tipo do lançamento."),
    status: z.string().optional().describe("Status do lançamento, ex.: pendente, pago."),
    onlyUnreconciled: z.boolean().optional().describe("Se verdadeiro, retorna só os não conciliados."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ clientId, type, status, onlyUnreconciled }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Não autenticado." }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("financial_entries")
      .select("id, client_id, type, description, counterparty, category, cost_center, due, amount, status, is_reconciled")
      .eq("client_id", clientId)
      .order("due")
      .limit(200);

    if (type) query = query.eq("type", type);
    if (status) query = query.eq("status", status);
    if (onlyUnreconciled) query = query.eq("is_reconciled", false);

    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { entries: data ?? [] },
    };
  },
});
