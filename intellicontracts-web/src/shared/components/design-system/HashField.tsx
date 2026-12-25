"use client";

import { useState, useCallback } from "react";
import { Copy, Check, ExternalLink } from "lucide-react";

export interface HashFieldProps {
  hash: string;
  label?: string;
  truncate?: boolean;
  truncateChars?: { prefix: number; suffix: number };
  verifyHref?: string;
  className?: string;
}

export function HashField({
  hash,
  label,
  truncate = true,
  truncateChars = { prefix: 8, suffix: 6 },
  verifyHref,
  className = "",
}: HashFieldProps) {
  const [hasCopied, setHasCopied] = useState(false);

  const displayHash =
    truncate && hash.length > truncateChars.prefix + truncateChars.suffix + 3
      ? `${hash.slice(0, truncateChars.prefix)}...${hash.slice(-truncateChars.suffix)}`
      : hash;

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(hash);
      setHasCopied(true);
      setTimeout(() => setHasCopied(false), 2000);
    } catch {
      setHasCopied(false);
    }
  }, [hash]);

  return (
    <div
      className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-border bg-surface-elevated/40 text-ink text-xs font-mono select-none ${className}`}
    >
      {label && (
        <span className="text-ink-faint font-sans font-medium text-[11px]">
          {label}:
        </span>
      )}
      <span className="text-ink-muted select-all tracking-tight" title={hash}>
        {displayHash}
      </span>

      <div className="inline-flex items-center gap-1 shrink-0 ml-1">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={
            hasCopied
              ? "Hash copiado al portapapeles"
              : "Copiar hash al portapapeles"
          }
          className="p-1 rounded text-ink-muted hover:text-ink hover:bg-surface active:bg-surface-hover transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust"
        >
          {hasCopied ? (
            <Check
              className="w-3.5 h-3.5 text-emerald-400"
              aria-hidden="true"
            />
          ) : (
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>

        {verifyHref && (
          <a
            href={verifyHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Verificar en explorador"
            className="p-1 rounded text-ink-muted hover:text-trust hover:bg-surface active:bg-surface-hover transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}
