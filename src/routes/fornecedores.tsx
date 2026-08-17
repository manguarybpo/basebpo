import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { PartyDialog } from "@/components/PartyDialog";
import { PartyList } from "@/components/PartyList";

export const Route = createFileRoute("/fornecedores")({
  head: () => ({
    meta: [
      { title: "Cadastro de fornecedores — AgroBPO Flow" },
      {
        name: "description",
        content:
          "Fornecedores e favorecidos do agro: insumos, arrendadores e prestadores, com documentos e endereço.",
      },
      { property: "og:title", content: "Cadastro de fornecedores — AgroBPO Flow" },
      {
        property: "og:description",
        content: "Base de favorecidos usada nos lançamentos e nas regras de conciliação.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FornecedoresPage,
});

function FornecedoresPage() {
  return (
    <AppShell
      title="Fornecedores"
      subtitle="Favorecidos usados em contas a pagar e nas regras de conciliação"
      actions={<PartyDialog role="fornecedor" />}
    >
      <PartyList role="fornecedor" />
    </AppShell>
  );
}