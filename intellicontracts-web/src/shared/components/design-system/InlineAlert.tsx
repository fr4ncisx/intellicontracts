import type { ReactNode } from "react";
import {
  Info,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  X,
} from "lucide-react";

export type AlertVariant = "info" | "success" | "warning" | "danger";

export interface InlineAlertProps {
  variant?: AlertVariant;
  title?: string;
  message: string;
  icon?: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const variantStyles: Record<
  AlertVariant,
  { container: string; iconClass: string; defaultIcon: ReactNode }
> = {
  info: {
    container:
      "bg-surface-elevated border-border border-l-2 border-l-trust text-ink",
    iconClass: "text-ink-muted",
    defaultIcon: <Info className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
  success: {
    container:
      "bg-surface-elevated border-border border-l-2 border-l-success text-ink",
    iconClass: "text-emerald-400",
    defaultIcon: (
      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
    ),
  },
  warning: {
    container:
      "bg-surface-elevated border-border border-l-2 border-l-warning text-ink",
    iconClass: "text-amber-400",
    defaultIcon: (
      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
    ),
  },
  danger: {
    container:
      "bg-surface-elevated border-border border-l-2 border-l-danger text-ink",
    iconClass: "text-rose-400",
    defaultIcon: (
      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
    ),
  },
};

export function InlineAlert({
  variant = "info",
  title,
  message,
  icon,
  action,
  onDismiss,
  className = "",
}: InlineAlertProps) {
  const currentVariant = variantStyles[variant];
  const role =
    variant === "danger" || variant === "warning" ? "alert" : "status";

  return (
    <div
      role={role}
      className={`rounded-xl border p-4 flex items-start gap-3 transition-colors ${currentVariant.container} ${className}`}
    >
      <div className={`mt-0.5 shrink-0 ${currentVariant.iconClass}`}>
        {icon ?? currentVariant.defaultIcon}
      </div>

      <div className="flex-1 space-y-1 min-w-0">
        {title && (
          <h5 className="text-sm font-semibold tracking-tight text-ink">
            {title}
          </h5>
        )}
        <p className="text-xs text-ink-muted leading-relaxed break-words">
          {message}
        </p>
        {action && <div className="pt-2">{action}</div>}
      </div>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar notificación"
          className="p-1 rounded-lg text-ink-muted hover:text-ink hover:bg-surface/50 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
