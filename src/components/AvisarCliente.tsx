import { useEffect, useMemo, useState } from "react";
import { Mail, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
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
import { useCadastros } from "@/context/cadastros-context";
import {
  buildAvisoMessage,
  buildAvisoSubject,
  getSavedContact,
  mailtoUrl,
  saveContact,
  timingFor,
  timingLabel,
  whatsappUrl,
  type AvisoItem,
  type AvisoTiming,
} from "@/lib/avisos";

type Props = {
  clientId: string;
  item: AvisoItem;
  /** força o tom da mensagem; por padrão é calculado pelo vencimento */
  timing?: AvisoTiming;
  size?: "sm" | "default";
  variant?: "outline" | "secondary" | "ghost" | "default";
  label?: string;
};

export function AvisarCliente({
  clientId,
  item,
  timing,
  size = "sm",
  variant = "outline",
  label = "Avisar cliente",
}: Props) {
  const { parties } = useCadastros();
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const momento = timing ?? timingFor(item.due, Boolean(item.docName && !item.title));

  const sugestao = useMemo(() => {
    const p = parties.find((x) => x.clientId === clientId && x.role === "cliente" && (x.phone || x.email));
    return { phone: p?.phone ?? "", email: p?.email ?? "" };
  }, [parties, clientId]);

  useEffect(() => {
    if (!open) return;
    const salvo = getSavedContact(clientId);
    setPhone(salvo?.phone || sugestao.phone);
    setEmail(salvo?.email || sugestao.email);
    setMessage(buildAvisoMessage(item, momento));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, clientId]);

  const enviarWhats = () => {
    if (!phone.trim()) {
      toast.error("Informe o WhatsApp do cliente.");
      return;
    }
    saveContact(clientId, { phone, email });
    window.open(whatsappUrl(phone, message), "_blank", "noopener,noreferrer");
    setOpen(false);
  };

  const enviarEmail = () => {
    if (!email.trim()) {
      toast.error("Informe o e-mail do cliente.");
      return;
    }
    saveContact(clientId, { phone, email });
    window.location.href = mailtoUrl(email, buildAvisoSubject(item, momento), message);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size={size} variant={variant} className="h-8 gap-1.5 text-xs">
          <Send className="size-3.5" /> {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Avisar cliente — {timingLabel[momento]}</DialogTitle>
          <DialogDescription>
            Confira o contato e o texto. O WhatsApp abre com a mensagem pronta; o e-mail abre no seu
            aplicativo de e-mail.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="aviso-phone">WhatsApp</Label>
            <Input
              id="aviso-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(63) 99999-0000"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="aviso-email">E-mail</Label>
            <Input
              id="aviso-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="financeiro@cliente.com.br"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="aviso-msg">Mensagem</Label>
          <Textarea
            id="aviso-msg"
            rows={9}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={enviarEmail}>
            <Mail className="size-4" /> Enviar por e-mail
          </Button>
          <Button onClick={enviarWhats}>
            <MessageCircle className="size-4" /> Abrir no WhatsApp
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
