import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import type { ReactNode } from "react";

export type StatusTone = "info" | "success" | "error";

interface StatusBannerProps {
  tone: StatusTone;
  title?: string;
  message: string;
  action?: ReactNode;
}

const TONE_STYLES: Record<StatusTone, string> = {
  info: "border-control-border bg-paper text-aubergine",
  success: "border-success/40 bg-success-bg text-success",
  error: "border-error/40 bg-error-bg text-error",
};

export function StatusBanner({ tone, title, message, action }: StatusBannerProps) {
  const Icon = tone === "error" ? AlertCircle : tone === "success" ? CheckCircle2 : Info;
  const role = tone === "error" ? "alert" : "status";

  return (
    <div
      role={role}
      aria-live={tone === "error" ? "assertive" : "polite"}
      className={`flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between ${TONE_STYLES[tone]}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div>
          {title ? <p className="font-semibold">{title}</p> : null}
          <p>{message}</p>
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
