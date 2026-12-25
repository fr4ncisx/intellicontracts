import type { ReactNode } from "react";
import { ShieldCheck, ExternalLink } from "lucide-react";

export interface TrustStatementProps {
  title: string;
  description: string;
  icon?: ReactNode;
  standard?: string;
  verificationUrl?: string;
  verificationLabel?: string;
  className?: string;
}

export function TrustStatement({
  title,
  description,
  icon,
  standard,
  verificationUrl,
  verificationLabel = "Verificar evidencia técnica",
  className = "",
}: TrustStatementProps) {
  return (
    <div
      className={`rounded-xl border border-border/80 bg-surface/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors hover:border-border hover:bg-surface/60 ${className}`}
    >
      <div className="flex items-start gap-3.5">
        <div className="p-2 rounded-lg bg-surface-elevated text-ink-muted border border-border shrink-0 mt-0.5">
          {icon ?? <ShieldCheck className="w-4 h-4" aria-hidden="true" />}
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-sm font-semibold text-ink tracking-tight">
              {title}
            </h4>
            {standard && (
              <span className="text-[10px] font-mono font-medium tracking-wide uppercase text-ink-muted">
                · {standard}
              </span>
            )}
          </div>
          <p className="text-xs text-ink-muted leading-relaxed max-w-xl">
            {description}
          </p>
        </div>
      </div>

      {verificationUrl && (
        <a
          href={verificationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-trust hover:text-trust-hover shrink-0 self-start sm:self-center transition-colors focus-visible:outline-none focus-visible:underline"
        >
          <span>{verificationLabel}</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
