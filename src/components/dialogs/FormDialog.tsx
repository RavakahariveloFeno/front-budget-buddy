import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
  className?: string;
  /** Call event.preventDefault() to keep the dialog open (e.g. to close a dropdown first). */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
}

export default function FormDialog({ open, onOpenChange, title, children, className, onEscapeKeyDown }: FormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onEscapeKeyDown={onEscapeKeyDown}
        className={cn("border-border max-h-[85vh] overflow-y-auto", className)}
        style={{ background: "hsl(225, 27%, 10%)" }}
      >
        <DialogHeader>
          <DialogTitle className="font-display" style={{ color: "hsl(var(--foreground))" }}>{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
