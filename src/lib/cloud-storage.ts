import { supabase } from "@/integrations/supabase/client";

export async function fetchCloudData<T>(storageKey: string, clientId: string, tableFallback?: string): Promise<T[]> {
  try {
    const local = localStorage.getItem(storageKey);
    const localData = local !== null ? JSON.parse(local) : [];

    const deletedKey = `agrobpo:deleted_ids:${clientId}`;
    const deletedIds: string[] = JSON.parse(localStorage.getItem(deletedKey) || "[]");

    // Tenta carregar do Supabase Cloud se conectado
    if (tableFallback === "obligations") {
      const { data, error } = await supabase.from("obligations").select("*").eq("client_id", clientId);

      if (!error && data && data.length > 0) {
        const mapped = data
          .filter((d: any) => !deletedIds.includes(d.id))
          .map((d: any) => ({
            id: d.id,
            clientId: d.client_id,
            title: d.title,
            amount: Number(d.amount),
            due: d.due,
            category: d.category,
            status: d.status,
            competence: d.competence,
            responsible: d.responsible,
            visibleToClient: d.visible_to_client,
            propertyName: (d.docs as any)?.propertyName,
            splitExpense: (d.docs as any)?.splitExpense,
            paidByThirdParty: (d.docs as any)?.paidByThirdParty,
          }));

        localStorage.setItem(storageKey, JSON.stringify(mapped));
        return mapped as T[];
      }
    }

    return (localData as any[]).filter((item: any) => !deletedIds.includes(item.id)) as T[];
  } catch {
    const local = localStorage.getItem(storageKey);
    return local !== null ? JSON.parse(local) : [];
  }
}

export async function saveCloudData<T>(storageKey: string, clientId: string, items: T[], tableFallback?: string) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));

    if (tableFallback === "obligations" && Array.isArray(items)) {
      for (const item of items as any[]) {
        if (!item.id?.startsWith("prop-ob-")) {
          await supabase.from("obligations").upsert({
            id: item.id,
            client_id: clientId,
            title: item.title,
            amount: item.amount,
            due: item.due,
            category: item.category || "Geral",
            status: item.status || "pendente",
            competence: item.competence || "08/2026",
            responsible: item.responsible || "Cliente",
            visible_to_client: true,
            docs: {
              propertyName: item.propertyName,
              splitExpense: item.splitExpense,
              paidByThirdParty: item.paidByThirdParty,
            },
          });
        }
      }
    }
  } catch (err) {
    console.warn("Falha ao salvar na nuvem:", err);
  }
}

export async function deleteCloudItem(table: string, id: string, clientId: string) {
  try {
    // 1. Adiciona à lista de bloqueio permanente
    const deletedKey = `agrobpo:deleted_ids:${clientId}`;
    const deletedIds: string[] = JSON.parse(localStorage.getItem(deletedKey) || "[]");
    if (!deletedIds.includes(id)) {
      deletedIds.push(id);
      localStorage.setItem(deletedKey, JSON.stringify(deletedIds));
    }

    // 2. Deleta no banco de dados Supabase
    if (table && id && !id.startsWith("prop-ob-")) {
      await supabase
        .from(table as any)
        .delete()
        .eq("id", id);
    }
  } catch (err) {
    console.warn("Erro ao deletar item na nuvem:", err);
  }
}
