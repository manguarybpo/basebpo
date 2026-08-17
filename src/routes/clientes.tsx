import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { PartyImportExport } from "@/components/PartyImportExport";
import { PartyDialog } from "@/components/PartyDialog";
import { PartyList } from "@/components/PartyList";

export const Route = createFileRoute("/clientes")({
  head: () => ({
    meta: [
      { title: "Cadastro de clientes — AgroBPO Flow" },
      {
        name: "description",
        content:
          "Cadastro de clientes pessoa física, jurídica e produtor rural, com foto, documentos e endereço completo.",
      },
      { property: "og:title", content: "Cadastro de clientes — AgroBPO Flow" },
      {
        property: "og:description",
        content: "Gerencie a carteira de clientes do BPO com dados fiscais e endereço.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClientesPage,
});

function ClientesPage() {
  return (
    <AppShell
      title="Clientes"
      subtitle="Carteira do BPO — pessoa física, jurídica e produtor rural"
      actions={
        <div className="flex flex-wrap gap-2">
          <PartyImportExport role="cliente" />
          <PartyDialog role="cliente" />
        </div>
      }
    >
      <PartyList role="cliente" />
    </AppShell>
  );
}