"use client";

import React from "react";

interface GlobalErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <html lang="en">
      <body className="antialiased bg-canvas text-ink min-h-screen flex items-center justify-center p-4">
        <main className="w-full max-w-md bg-surface p-8 rounded-2xl border border-border shadow-sm text-center space-y-5">
          <div className="w-16 h-16 rounded-xl bg-danger-subtle border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
            <svg
              className="w-8 h-8"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect width="20" height="8" x="2" y="2" rx="2" ry="2" />
              <rect width="20" height="8" x="2" y="14" rx="2" ry="2" />
              <line x1="6" x2="6.01" y1="6" y2="6" />
              <line x1="6" x2="6.01" y1="18" y2="18" />
            </svg>
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-ink">
              Critical Application Error
            </h1>
            <p className="text-xs text-ink-muted leading-relaxed">
              A root-level exception occurred. Please attempt to recover by
              resetting the application state.
            </p>
          </div>
          {error?.digest ? (
            <p className="text-[11px] text-ink-muted bg-canvas-subtle p-2 rounded-lg border border-border font-medium">
              Error Digest: {error.digest}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => reset()}
            className="w-full min-h-11 px-5 py-2.5 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
              <path d="M21 3v5h-5" />
              <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
              <path d="M8 16H3v5" />
            </svg>
            <span>Reload Application</span>
          </button>
        </main>
      </body>
    </html>
  );
}
