import { useState } from "react";
import { Building2, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useActiveClient } from "@/context/client-context";
import { createClient, slugify } from "@/lib/remote";
import type { ClientKind } from "@/lib/mock-data";
import { segments, type SegmentId } from "@/lib/segments";

const kinds: { id: ClientKind; label: string }[] = [
  { id: "PF", label: "Pessoa Física" },
  { id: "PJ", label: "Pessoa Jurídica" },
  { id: "RURAL", label: "Produtor Rural" },
];

export function ClientCreatePanel() {
  const { clients, refreshClients } = useActiveClient();
  const [name, setName] = useState("");
  const [doc, setDoc] = useState("");
  const [city, setCity] = useState("");
  const [kind, setKind] = useState<ClientKind>("PJ");
  const [segment, setSegment] = useState<SegmentId>("comercio");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (name.trim().length < 3) {
      toast.error("Informe o nome do cliente.");
      return;
    }
    setBusy(true);
    try {
      await createClient({
        id: `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim(),
        doc: doc.trim(),
        kind,
        segment,
        city: city.trim(),
      });
      await refreshClients();
      toast.success(`${name.trim()} cadastrado. Libere o acesso na aba "Acesso por cliente".`);
      setName("");
      setDoc("");
      setCity("");
    } catch {
      toast.error("Não foi possível criar o cliente (somente o administrador pode).");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,26rem)_1fr]">
      <div className="panel space-y-4 p-5">
        <div className="flex items-center gap-2">
          <Building2 className="size-4 text-primary" />
          <p className="font-medium">Novo cliente da carteira</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cli-nome">Nome / razão social</Label>
          <Input id="cli-nome" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cli-doc">CPF / CNPJ</Label>
          <Input id="cli-doc" value={doc} maxLength={20} onChange={(e) => setDoc(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cli-cidade">Cidade / UF</Label>
          <Input id="cli-cidade" value={city} maxLength={80} onChange={(e) => setCity(e.target.value)} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Tipo</Label>
            <Select value={kind} onValueChange={(v) => setKind(v as ClientKind)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {kinds.map((k) => (
                  <SelectItem key={k.id} value={k.id}>{k.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Nicho</Label>
            <Select value={segment} onValueChange={(v) => setSegment(v as SegmentId)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.values(segments).map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button className="w-full" disabled={busy} onClick={() => void submit()}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          Criar cliente
        </Button>
      </div>

      <div className="panel overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Documento</th>
              <th className="px-4 py-3">Cidade</th>
              <th className="px-4 py-3">Nicho</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c.id} className="border-b border-border/60 last:border-0">
                <td className="px-4 py-3 font-medium">{c.name}</td>
                <td className="num px-4 py-3 text-muted-foreground">{c.doc || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{c.city || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{segments[c.segment].label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
