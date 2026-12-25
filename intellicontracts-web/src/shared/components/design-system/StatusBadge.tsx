import type { ReactNode } from "react";
import {
  FileEdit,
  Clock,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  XCircle,
} from "lucide-react";

export type SemanticStatus =
  | "draft"
  | "pending_signatures"
  | "signed"
  | "registered_on_chain"
  | "revoked"
  | "expired";

export type BadgeVariant =
  "trust" | "success" | "warning" | "danger" | "neutral";
export type BadgeSize = "sm" | "md";

export interface StatusBadgeProps {
  status?: SemanticStatus;
  variant?: BadgeVariant;
  label?: string;
  icon?: ReactNode;
  size?: BadgeSize;
  className?: string;
}

interface StatusConfig {
  variant: BadgeVariant;
  defaultLabel: string;
  defaultIcon: ReactNode;
}

const statusConfigs: Record<SemanticStatus, StatusConfig> = {
  draft: {
    variant: "neutral",
    defaultLabel: "Borrador",
    defaultIcon: (
      <FileEdit className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    ),
  },
  pending_signatures: {
    variant: "warning",
    defaultLabel: "Pendiente de Firmas",
    defaultIcon: <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  signed: {
    variant: "success",
    defaultLabel: "Firmado",
    defaultIcon: (
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    ),
  },
  registered_on_chain: {
    variant: "trust",
    defaultLabel: "Anclado en Blockchain",
    defaultIcon: (
      <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    ),
  },
  revoked: {
    variant: "danger",
    defaultLabel: "Revocado",
    defaultIcon: (
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    ),
  },
  expired: {
    variant: "danger",
    defaultLabel: "Expirado",
    defaultIcon: (
      <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    ),
  },
};

const variantClasses: Record<BadgeVariant, string> = {
  trust: "bg-surface-elevated text-ink border-border",
  success: "bg-surface-elevated text-ink border-border",
  warning: "bg-surface-elevated text-ink border-border",
  danger: "bg-surface-elevated text-ink border-border",
  neutral: "bg-surface-elevated text-ink-muted border-border",
};

const iconVariantClasses: Record<BadgeVariant, string> = {
  trust: "text-trust",
  success: "text-emerald-400",
  warning: "text-amber-400",
  danger: "text-rose-400",
  neutral: "text-ink-muted",
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: "px-2 py-0.5 text-xs gap-1.5",
  md: "px-2.5 py-1 text-xs gap-2",
};

export function StatusBadge({
  status,
  variant,
  label,
  icon,
  size = "md",
  className = "",
}: StatusBadgeProps) {
  const config = status ? statusConfigs[status] : undefined;
  const resolvedVariant = variant ?? config?.variant ?? "neutral";
  const resolvedLabel = label ?? config?.defaultLabel ?? "";
  const resolvedIcon = icon ?? config?.defaultIcon;

  return (
    <span
      className={`inline-flex items-center font-medium border rounded-md select-none tracking-tight ${variantClasses[resolvedVariant]} ${sizeClasses[size]} ${className}`}
    >
      {resolvedIcon && (
        <span
          className={`inline-flex shrink-0 ${iconVariantClasses[resolvedVariant]}`}
        >
          {resolvedIcon}
        </span>
      )}
      <span>{resolvedLabel}</span>
    </span>
  );
}
