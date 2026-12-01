import { Info, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PanelLoading({ message }: { message: string }) {
  return (
    <div className="stat-card flex items-center gap-3 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
      <LoaderCircle size={16} className="animate-spin" />
      {message}
    </div>
  );
}

export function PanelError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-xl border p-5" style={{ borderColor: "hsl(var(--destructive) / 0.35)", color: "hsl(var(--destructive))" }}>
      <p>{message}</p>
      <Button variant="outline" className="mt-3" onClick={onRetry}>
        Réessayer
      </Button>
    </div>
  );
}

interface PanelInsufficientDataProps {
  title: string;
  explanation: string;
  observedMonths: number;
  minimumMonths: number;
  progressLabel?: string;
  progressDetail?: string;
  footer: string;
}

export function PanelInsufficientData({
  title,
  explanation,
  observedMonths,
  minimumMonths,
  progressLabel = "Historique disponible",
  progressDetail,
  footer,
}: PanelInsufficientDataProps) {
  const progress = minimumMonths > 0
    ? Math.min(100, Math.round((observedMonths / minimumMonths) * 100))
    : 0;

  return (
    <div
      className="rounded-2xl border p-6"
      style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: "hsl(var(--info-dim))", color: "hsl(var(--info))" }}
        >
          <Info size={19} />
        </div>
        <div className="flex-1">
          <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
            {title}
          </p>
          <p className="text-sm mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
            {explanation}
          </p>

          <div className="mt-4 rounded-xl p-4" style={{ background: "hsl(var(--secondary))" }}>
            <div className="flex items-center justify-between text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
              <span>{progressLabel}</span>
              <span style={{ color: "hsl(var(--foreground))" }}>{progressDetail}</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full" style={{ background: "hsl(var(--border))" }}>
              <div
                className="h-1.5 rounded-full transition-all"
                style={{ width: `${progress}%`, background: "hsl(var(--info))" }}
              />
            </div>
          </div>

          <p className="text-xs mt-3" style={{ color: "hsl(var(--muted-foreground))" }}>
            {footer}
          </p>
        </div>
      </div>
    </div>
  );
}
