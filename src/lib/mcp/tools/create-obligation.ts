import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "create_obligation",
  title: "Criar obrigação financeira",
  description: "Cria uma nova obrigação financeira para um cliente do BPO.",
  inputSchema: {
    clientId: z.string().describe("ID do cliente."),
    title: z.string().describe("Descrição da obrigação, ex.: DAS Simples Nacional."),
    category: z
      .enum(["Tributo", "Folha", "Fornecedor", "Financiamento", "Taxa"])
      .describe("Categoria da obrigação."),
    competence: z.string().describe("Competência no formato AAAA-MM."),
    due: z.string().describe("Vencimento no formato AAAA-MM-DD."),
    amount: z.number().describe("Valor em reais."),
    responsible: z.string().optional().describe("Responsável pela obrigação."),
    visibleToClient: z.boolean().optional().describe("Se o cliente vê a obrigação no portal."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Não autenticado." }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("obligations")
      .insert({
        client_id: input.clientId,
        title: input.title,
        category: input.category,
        competence: input.competence,
        due: input.due,
        amount: input.amount,
        status: "pendente",
        responsible: input.responsible ?? ctx.getUserEmail() ?? "BPO",
        visible_to_client: input.visibleToClient ?? true,
        docs: [],
        created_by: ctx.getUserId(),
      })
      .select()
      .single();

    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data) }],
      structuredContent: { obligation: data },
    };
  },
});
