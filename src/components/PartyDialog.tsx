import { useState, type ReactNode } from "react";
import { Camera, Plus } from "lucide-react";
import { toast } from "sonner";
import { useCadastros } from "@/context/cadastros-context";
import { personKindLabel, type PartyRole, type PersonKind } from "@/lib/cadastros";
import { maskCEP, maskCNPJ, maskCPF, maskPhone } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const emptyAddress = { cep: "", street: "", number: "", district: "", city: "", uf: "" };

export function PartyDialog({ role, trigger }: { role: PartyRole; trigger?: ReactNode }) {
  const { addParty } = useCadastros();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<PersonKind>("RURAL");
  const [name, setName] = useState("");
  const [tradeName, setTradeName] = useState("");
  const [doc, setDoc] = useState("");
  const [ie, setIe] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [address, setAddress] = useState({ ...emptyAddress });

  const isPF = kind === "PF";
  const docLabel = isPF ? "CPF" : kind === "RURAL" ? "CPF ou CNPJ" : "CNPJ";

  const reset = () => {
    setName("");
    setTradeName("");
    setDoc("");
    setIe("");
    setEmail("");
    setPhone("");
    setNote("");
    setPhoto(undefined);
    setAddress({ ...emptyAddress });
  };

  const save = () => {
    if (name.trim().length < 3) {
      toast.error("Informe o nome completo / razão social");
      return;
    }
    if (doc.replace(/\D/g, "").length < 11) {
      toast.error(`Informe um ${docLabel} válido`);
      return;
    }
    addParty({
      role,
      kind,
      name: name.trim().slice(0, 120),
      tradeName: tradeName.trim() || undefined,
      doc,
      ie: ie.trim() || undefined,
      email: email.trim().slice(0, 255),
      phone,
      photo,
      address,
      active: true,
      note: note.trim().slice(0, 400) || undefined,
    });
    toast.success(`${role === "cliente" ? "Cliente" : "Fornecedor"} cadastrado`);
    reset();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <Plus className="size-4" /> Novo {role}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo {role === "cliente" ? "cliente" : "fornecedor"}</DialogTitle>
          <DialogDescription>
            Pessoa física, jurídica ou produtor rural — com foto, documentos e endereço.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={kind} onValueChange={(v) => setKind(v as PersonKind)}>
          <TabsList className="w-full">
            {(Object.keys(personKindLabel) as PersonKind[]).map((k) => (
              <TabsTrigger key={k} value={k} className="flex-1">
                {personKindLabel[k]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="mt-2 grid gap-4">
          <div className="flex items-center gap-4">
            <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-dashed border-border bg-surface-2">
              {photo ? (
                <img src={photo} alt="Foto do cadastro" className="size-full object-cover" />
              ) : (
                <Camera className="size-6 text-muted-foreground" />
              )}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="foto">Foto / logotipo</Label>
              <Input
                id="foto"
                type="file"
                accept="image/*"
                onChange={(ev) => {
                  const file = ev.target.files?.[0];
                  if (file) setPhoto(URL.createObjectURL(file));
                }}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="nome">{isPF ? "Nome completo" : "Razão social"}</Label>
              <Input id="nome" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="fantasia">{isPF ? "Apelido" : "Nome fantasia"}</Label>
              <Input id="fantasia" maxLength={120} value={tradeName} onChange={(e) => setTradeName(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="doc">{docLabel}</Label>
              <Input
                id="doc"
                inputMode="numeric"
                className="num"
                value={doc}
                placeholder={isPF ? "000.000.000-00" : "00.000.000/0000-00"}
                onChange={(e) =>
                  setDoc(
                    isPF || e.target.value.replace(/\D/g, "").length <= 11
                      ? maskCPF(e.target.value)
                      : maskCNPJ(e.target.value),
                  )
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ie">
                {kind === "RURAL" ? "Inscrição de produtor rural" : "Inscrição estadual"}
              </Label>
              <Input id="ie" maxLength={30} value={ie} onChange={(e) => setIe(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="tel">Telefone</Label>
              <Input
                id="tel"
                inputMode="numeric"
                className="num"
                placeholder="(00) 00000-0000"
                value={phone}
                onChange={(e) => setPhone(maskPhone(e.target.value))}
              />
            </div>
          </div>

          <div className="rounded-md border border-border p-3">
            <p className="mb-3 text-xs tracking-wide text-muted-foreground uppercase">Endereço</p>
            <div className="grid gap-3 sm:grid-cols-6">
              <div className="grid gap-2 sm:col-span-2">
                <Label htmlFor="cep">CEP</Label>
                <Input
                  id="cep"
                  inputMode="numeric"
                  className="num"
                  placeholder="00000-000"
                  value={address.cep}
                  onChange={(e) => setAddress({ ...address, cep: maskCEP(e.target.value) })}
                />
              </div>
              <div className="grid gap-2 sm:col-span-3">
                <Label htmlFor="rua">Logradouro</Label>
                <Input id="rua" maxLength={140} value={address.street} onChange={(e) => setAddress({ ...address, street: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="numero">Número</Label>
                <Input id="numero" maxLength={10} value={address.number} onChange={(e) => setAddress({ ...address, number: e.target.value })} />
              </div>
              <div className="grid gap-2 sm:col-span-2">
                <Label htmlFor="bairro">Bairro</Label>
                <Input id="bairro" maxLength={80} value={address.district} onChange={(e) => setAddress({ ...address, district: e.target.value })} />
              </div>
              <div className="grid gap-2 sm:col-span-3">
                <Label htmlFor="cidade">Cidade</Label>
                <Input id="cidade" maxLength={80} value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="uf">UF</Label>
                <Input
                  id="uf"
                  maxLength={2}
                  value={address.uf}
                  onChange={(e) => setAddress({ ...address, uf: e.target.value.toUpperCase() })}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="obs">Observações</Label>
            <Textarea id="obs" maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>

          <Button onClick={save}>Salvar cadastro</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}