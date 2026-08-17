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

export function NewClientDialog({
  onCreated,
  trigger,
}: {
  onCreated?: (id: string) => void;
  trigger?: React.ReactNode;
}) {
  const { refreshClients } = useActiveClient();
  const [open, setOpen] = useState(false);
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
      const created = await createClient({
        id: `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim(),
        doc: doc.trim(),
        kind,
        segment,
        city: city.trim(),
      });
      await refreshClients();
      toast.success(`${created.name} cadastrado.`);
      setName("");
      setDoc("");
      setCity("");
      setOpen(false);
      onCreated?.(created.id);
    } catch {
      toast.error("Não foi possível criar o cliente (somente o administrador pode).");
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo cliente da carteira</DialogTitle>
          <DialogDescription>
            Cadastre pessoa física, jurídica ou produtor rural e escolha o nicho de atuação.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="np-nome">Nome / razão social</Label>
            <Input id="np-nome" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="np-doc">CPF / CNPJ</Label>
              <Input id="np-doc" value={doc} maxLength={20} onChange={(e) => setDoc(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="np-cidade">Cidade / UF</Label>
              <Input id="np-cidade" value={city} maxLength={80} onChange={(e) => setCity(e.target.value)} />
            </div>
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
        </div>
        <DialogFooter>
          <Button disabled={busy} onClick={() => void submit()}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
            Criar cliente
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}