import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useActiveClient } from "@/context/client-context";
import { createClient, slugify } from "@/lib/remote";
import type { ClientKind } from "@/lib/mock-data";
import { segments, type SegmentId } from "@/lib/segments";
import { maskCPF, maskCNPJ } from "@/lib/format";

const kinds: { id: ClientKind; label: string }[] = [
  { id: "PF", label: "Pessoa Física" },
  { id: "PJ", label: "Pessoa Jurídica" },
  { id: "RURAL", label: "Produtor Rural" },
];

export function NewClientDialog({
  onCreated,
  trigger,
}: {
  onCreated?: (id: string) => void;
  trigger?: React.ReactNode;
}) {
  const { refreshClients, setClientId } = useActiveClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [doc, setDoc] = useState("");
  const [city, setCity] = useState("");
  const [kind, setKind] = useState<ClientKind>("PJ");
  const [segment, setSegment] = useState<SegmentId>("agro");
  const [busy, setBusy] = useState(false);

  const handleDocChange = (val: string) => {
    const clean = val.replace(/\D/g, "");
    if (kind === "PF" || clean.length <= 11) {
      setDoc(maskCPF(clean));
    } else {
      setDoc(maskCNPJ(clean));
    }
  };

  const submit = async () => {
    if (name.trim().length < 3) {
      toast.error("Informe o nome ou razão social do cliente.");
      return;
    }
    setBusy(true);
    try {
      const newId = `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`;
      const created = await createClient({
        id: newId,
        name: name.trim(),
        doc: doc.trim(),
        kind,
        segment,
        city: city.trim(),
      });

      await refreshClients();
      setClientId(created.id);
      toast.success(`Cliente "${created.name}" cadastrado com sucesso!`);
      setName("");
      setDoc("");
      setCity("");
      setOpen(false);
      onCreated?.(created.id);
    } catch (err: any) {
      const msg = err?.message || "Erro de permissão no banco de dados.";
      toast.error(`Não foi possível criar o cliente: ${msg}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <Plus className="size-4" /> Novo cliente
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Novo cliente da carteira</DialogTitle>
          <DialogDescription>
            Cadastre pessoa física, jurídica ou produtor rural e escolha o nicho de atuação.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="np-nome">Nome / Razão Social *</Label>
            <Input
              id="np-nome"
              placeholder="Ex: Fazenda Santa Rita ou Iago Carvalho"
              value={name}
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="np-doc">CPF / CNPJ</Label>
              <Input
                id="np-doc"
                placeholder="000.000.000-00"
                value={doc}
                maxLength={20}
                onChange={(e) => handleDocChange(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="np-cidade">Cidade / UF</Label>
              <Input
                id="np-cidade"
                placeholder="Palmas / TO"
                value={city}
                maxLength={80}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Tipo de Pessoa</Label>
              <Select value={kind} onValueChange={(v) => setKind(v as ClientKind)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {kinds.map((k) => (
                    <SelectItem key={k.id} value={k.id}>
                      {k.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Nicho de Atuação</Label>
              <Select value={segment} onValueChange={(v) => setSegment(v as SegmentId)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(segments).map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" type="button" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button disabled={busy} onClick={() => void submit()}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
            Criar cliente
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
