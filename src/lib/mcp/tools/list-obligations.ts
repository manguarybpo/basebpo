import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_obligations",
  title: "Listar obrigações financeiras",
  description:
    "Lista obrigações financeiras (tributos, folha, fornecedores, taxas) com filtros opcionais por cliente, status e vencimento.",
  inputSchema: {
    clientId: z.string().optional().describe("ID do cliente (ex.: fazenda-boa-vista)."),
    status: z
      .enum(["pendente", "aprovado", "pago", "atrasado"])
      .optional()
      .describe("Filtra pelo status da obrigação."),
    dueBefore: z.string().optional().describe("Data limite de vencimento no formato AAAA-MM-DD."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ clientId, status, dueBefore }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Não autenticado." }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("obligations")
      .select("id, client_id, title, category, competence, due, amount, status, responsible")
      .order("due")
      .limit(200);

    if (clientId) query = query.eq("client_id", clientId);
    if (status) query = query.eq("status", status);
    if (dueBefore) query = query.lte("due", dueBefore);

    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { obligations: data ?? [] },
    };
  },
});
