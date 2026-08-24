import { useRef, useState } from "react";
import { Paperclip, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export type DroppedFile = { name: string; size: number };

type FileDropzoneProps = {
  files: DroppedFile[];
  onFilesAdded: (files: File[]) => void;
  onRemove: (name: string) => void;
  accept?: string;
  multiple?: boolean;
};

export function FileDropzone({
  files,
  onFilesAdded,
  onRemove,
  accept = ".pdf,.xml,.png,.jpg,.jpeg,.ofx,.csv",
  multiple = true,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOver, setIsOver] = useState(false);

  const add = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    onFilesAdded(Array.from(list));
  };

  return (
    <div className="space-y-2">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsOver(true);
        }}
        onDragLeave={() => setIsOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsOver(false);
          add(e.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
          isOver ? "border-primary bg-primary/10" : "border-primary/40 bg-primary/5 hover:bg-primary/10"
        }`}
      >
        <UploadCloud className="size-6 text-primary" />
        <p className="text-xs font-semibold text-foreground">Arraste ou clique para anexar</p>
        <p className="text-[11px] text-muted-foreground">PDF, imagem, XML, OFX ou CSV</p>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {files.length > 0 && (
        <ul className="space-y-1">
          {files.map((f) => (
            <li
              key={f.name}
              className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-2 py-1.5"
            >
              <span className="flex min-w-0 items-center gap-1.5 text-xs text-foreground">
                <Paperclip className="size-3.5 shrink-0 text-primary" />
                <span className="truncate">{f.name}</span>
              </span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                onClick={() => onRemove(f.name)}
              >
                <X className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
