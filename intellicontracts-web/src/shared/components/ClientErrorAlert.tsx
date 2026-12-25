"use client";

import React from "react";
import Link from "next/link";
import {
  ShieldAlert,
  KeyRound,
  FileWarning,
  WifiOff,
  AlertCircle,
  X,
  ArrowRight,
  Info,
} from "lucide-react";
import type {
  ClientErrorDetail,
  ClientErrorCategory,
} from "../i18n/error-resolver";
import { useI18n } from "../i18n/i18n-context";
import { resolveClientError } from "../i18n/error-resolver";

export interface ClientErrorAlertProps {
  readonly error?: unknown;
  readonly errorDetail?: ClientErrorDetail | null;
  readonly onDismiss?: () => void;
  readonly onRetry?: () => void;
  readonly className?: string;
}

function getCategoryIcon(category: ClientErrorCategory) {
  switch (category) {
    case "auth":
      return <KeyRound className="w-4 h-4 text-amber-400" />;
    case "security":
      return <ShieldAlert className="w-4 h-4 text-rose-400" />;
    case "verification":
      return <FileWarning className="w-4 h-4 text-rose-400" />;
    case "network":
      return <WifiOff className="w-4 h-4 text-warning" />;
    case "validation":
    default:
      return <AlertCircle className="w-4 h-4 text-rose-400" />;
  }
}

export const ClientErrorAlert: React.FC<ClientErrorAlertProps> = ({
  error,
  errorDetail,
  onDismiss,
  onRetry,
  className = "",
}) => {
  const { t } = useI18n();

  const detail: ClientErrorDetail | null =
    errorDetail ?? (error ? resolveClientError(error, t) : null);

  if (!detail) {
    return null;
  }

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`relative w-full rounded-xl bg-surface-elevated border border-border border-l-4 border-l-danger px-3.5 py-3 text-ink transition-colors duration-150 mb-4 ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <div className="w-7 h-7 rounded-lg bg-surface border border-border flex items-center justify-center shrink-0 mt-0.5">
          {getCategoryIcon(detail.category)}
        </div>

        <div className="flex-1 min-w-0">
          <h4 className="text-xs sm:text-sm font-semibold text-ink leading-snug">
            {detail.title}
          </h4>

          <p className="mt-0.5 text-xs text-ink-muted leading-relaxed">
            {detail.message}
          </p>

          {detail.suggestion && (
            <div className="mt-2 px-2.5 py-2 rounded-lg bg-canvas-subtle border border-border text-[11px] text-ink-muted flex items-start gap-2">
              <Info className="w-3.5 h-3.5 text-ink-muted shrink-0 mt-0.5" />
              <span className="leading-snug">{detail.suggestion}</span>
            </div>
          )}

          {(detail.action?.href || onRetry) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              {detail.action?.href && (
                <Link
                  href={detail.action.href}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-ink hover:underline"
                >
                  <span>{detail.action.label}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              )}

              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center px-2.5 py-1 rounded-md bg-surface hover:bg-surface-hover text-xs font-medium text-ink border border-border whitespace-nowrap transition-colors cursor-pointer"
                >
                  {t.clientErrors.tryAgain}
                </button>
              )}
            </div>
          )}
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            title={t.clientErrors.dismiss}
            className="p-1 rounded-md text-ink-muted hover:text-ink hover:bg-surface/60 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span className="sr-only">{t.clientErrors.dismiss}</span>
          </button>
        )}
      </div>
    </div>
  );
};
