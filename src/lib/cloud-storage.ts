import { supabase } from "@/integrations/supabase/client";

export async function fetchCloudData<T>(storageKey: string, clientId: string, tableFallback?: string): Promise<T[]> {
  try {
    const local = localStorage.getItem(storageKey);
    const localData = local ? JSON.parse(local) : [];

    // Tenta carregar do Supabase Cloud se conectado
    if (tableFallback === "obligations") {
      const { data, error } = await supabase
        .from("obligations")
        .select("*")
        .eq("client_id", clientId);

      if (!error && data && data.length > 0) {
        const mapped = data.map((d: any) => ({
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

    return localData as T[];
  } catch {
    const local = localStorage.getItem(storageKey);
    return local ? JSON.parse(local) : [];
  }
}

export async function saveCloudData<T>(storageKey: string, clientId: string, items: T[], tableFallback?: string) {
  try {
    // 1. Grava no cache local instantâneo
    localStorage.setItem(storageKey, JSON.stringify(items));

    // 2. Grava na nuvem Supabase em background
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
    console.warn("Falha na sincronização em nuvem, mantendo cache local:", err);
  }
}
