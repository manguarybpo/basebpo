import { ImportExport } from "@/components/ImportExport";
import { useCadastros } from "@/context/cadastros-context";
import { parseBool } from "@/lib/csv";
import type { Party, PartyRole, PersonKind } from "@/lib/cadastros";

const HEADERS = [
  "tipo_pessoa", "nome", "nome_fantasia", "documento", "inscricao_estadual",
  "email", "telefone", "cep", "logradouro", "numero", "bairro", "cidade", "uf", "ativo", "observacao",
];

const kinds: PersonKind[] = ["PF", "PJ", "RURAL"];

export function PartyImportExport({ role }: { role: PartyRole }) {
  const { parties, addParties } = useCadastros();
  const entity = role === "cliente" ? "clientes" : "fornecedores";

  return (
    <ImportExport
      entity={entity}
      headers={HEADERS}
      sample={[
        {
          tipo_pessoa: "PJ", nome: "Comércio Bom Preço Ltda", nome_fantasia: "Bom Preço",
          documento: "12.345.678/0001-99", inscricao_estadual: "GO-10.000.000-1",
          email: "financeiro@bompreco.com.br", telefone: "(64) 3622-0000", cep: "75900-000",
          logradouro: "Av. Central", numero: "100", bairro: "Centro", cidade: "Rio Verde", uf: "GO",
          ativo: "sim", observacao: "",
        },
        {
          tipo_pessoa: "PF", nome: "Maria Souza", nome_fantasia: "", documento: "123.456.789-00",
          inscricao_estadual: "", email: "maria@email.com", telefone: "(62) 99999-0000",
          cep: "74000-000", logradouro: "Rua 7", numero: "45", bairro: "Setor Sul", cidade: "Goiânia",
          uf: "GO", ativo: "sim", observacao: "",
        },
        {
          tipo_pessoa: "RURAL", nome: "Sítio Boa Esperança", nome_fantasia: "", documento: "987.654.321-00",
          inscricao_estadual: "MT-22.114.887-1", email: "sitio@email.com", telefone: "(66) 98000-1122",
          cep: "78890-000", logradouro: "Estrada Vicinal", numero: "s/n", bairro: "Zona Rural",
          cidade: "Sorriso", uf: "MT", ativo: "sim", observacao: "",
        },
      ]}
      exportRows={() =>
        parties
          .filter((p) => p.role === role)
          .map((p) => ({
            tipo_pessoa: p.kind,
            nome: p.name,
            nome_fantasia: p.tradeName ?? "",
            documento: p.doc,
            inscricao_estadual: p.ie ?? "",
            email: p.email,
            telefone: p.phone,
            cep: p.address.cep,
            logradouro: p.address.street,
            numero: p.address.number,
            bairro: p.address.district,
            cidade: p.address.city,
            uf: p.address.uf,
            ativo: p.active ? "sim" : "nao",
            observacao: p.note ?? "",
          }))
      }
      onImport={(rows) => {
        const errors: string[] = [];
        const parsed: Array<Omit<Party, "id" | "clientId">> = [];
        rows.forEach((r, i) => {
          const name = (r["nome"] ?? "").trim();
          if (name.length < 2) {
            errors.push(`Linha ${i + 2}: coluna "nome" obrigatória`);
            return;
          }
          const kindRaw = (r["tipo_pessoa"] ?? "PJ").trim().toUpperCase();
          const kind = (kinds.includes(kindRaw as PersonKind) ? kindRaw : "PJ") as PersonKind;
          parsed.push({
            role,
            kind,
            name,
            tradeName: (r["nome_fantasia"] ?? "").trim() || undefined,
            doc: (r["documento"] ?? "").trim(),
            ie: (r["inscricao_estadual"] ?? "").trim() || undefined,
            email: (r["email"] ?? "").trim(),
            phone: (r["telefone"] ?? "").trim(),
            address: {
              cep: (r["cep"] ?? "").trim(),
              street: (r["logradouro"] ?? "").trim(),
              number: (r["numero"] ?? "").trim(),
              district: (r["bairro"] ?? "").trim(),
              city: (r["cidade"] ?? "").trim(),
              uf: (r["uf"] ?? "").trim().toUpperCase().slice(0, 2),
            },
            active: parseBool(r["ativo"] ?? "sim"),
            note: (r["observacao"] ?? "").trim() || undefined,
          });
        });
        if (parsed.length) addParties(parsed);
        return { imported: parsed.length, errors };
      }}
    />
  );
}
