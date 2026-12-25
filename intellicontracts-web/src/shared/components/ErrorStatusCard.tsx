import React from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Compass,
  Hourglass,
  ServerCrash,
  KeyRound,
  ArrowLeft,
  Home,
} from "lucide-react";

export interface ErrorAction {
  readonly label: string;
  readonly href?: string;
  readonly onClick?: () => void;
}

export interface ErrorStatusCardProps {
  readonly statusCode: 401 | 403 | 404 | 429 | 500;
  readonly title: string;
  readonly description: string;
  readonly technicalDetails?: string;
  readonly diagnosticLabel?: string;
  readonly primaryAction: ErrorAction;
  readonly secondaryAction?: ErrorAction;
}

function getStatusIcon(code: number) {
  switch (code) {
    case 401:
      return <KeyRound className="w-8 h-8 text-amber-400" />;
    case 403:
      return <ShieldAlert className="w-8 h-8 text-rose-400" />;
    case 404:
      return <Compass className="w-8 h-8 text-ink-muted" />;
    case 429:
      return <Hourglass className="w-8 h-8 text-warning" />;
    case 500:
    default:
      return <ServerCrash className="w-8 h-8 text-rose-400" />;
  }
}

export function ErrorStatusCard({
  statusCode,
  title,
  description,
  technicalDetails,
  diagnosticLabel,
  primaryAction,
  secondaryAction,
}: ErrorStatusCardProps) {
  return (
    <main className="min-h-[80vh] flex items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-lg bg-surface rounded-2xl border border-border shadow-sm p-6 sm:p-10 text-center space-y-6 animate-fade-in-up">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-16 h-16 rounded-xl bg-surface-elevated border border-border flex items-center justify-center">
            {getStatusIcon(statusCode)}
          </div>
          <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-ink-muted">
            HTTP {statusCode}
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            {title}
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed max-w-md mx-auto">
            {description}
          </p>
        </div>

        {technicalDetails && (
          <div className="bg-canvas-subtle border border-border rounded-xl p-3 text-left">
            <span className="text-[10px] uppercase tracking-wider text-ink-muted block mb-1 font-semibold">
              {diagnosticLabel || "Contexto de Diagnóstico"}
            </span>
            <div className="text-xs text-ink break-all font-medium">
              {technicalDetails}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          {primaryAction.href ? (
            <Link
              href={primaryAction.href}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <Home className="w-4 h-4" />
              <span>{primaryAction.label}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>{primaryAction.label}</span>
            </button>
          )}

          {secondaryAction &&
            (secondaryAction.href ? (
              <Link
                href={secondaryAction.href}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-surface-elevated hover:bg-surface-hover text-ink border border-border text-xs font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{secondaryAction.label}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-surface-elevated hover:bg-surface-hover text-ink border border-border text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{secondaryAction.label}</span>
              </button>
            ))}
        </div>
      </div>
    </main>
  );
}
