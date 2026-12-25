import React from "react";

interface SkeletonProps {
  readonly className?: string;
}

export function SkeletonPulse({ className = "h-4 w-full" }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer rounded-md ${className}`}
    />
  );
}

export function SkeletonCard({ className = "" }: SkeletonProps) {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className={`bg-surface rounded-xl p-6 border border-border space-y-4 ${className}`}
    >
      <div className="flex items-center justify-between">
        <SkeletonPulse className="h-5 w-1/3 rounded-lg" />
        <SkeletonPulse className="h-6 w-20 rounded-md" />
      </div>
      <SkeletonPulse className="h-4 w-full" />
      <SkeletonPulse className="h-4 w-4/5" />
      <div className="pt-4 border-t border-border-subtle flex items-center justify-between">
        <SkeletonPulse className="h-4 w-24" />
        <SkeletonPulse className="h-8 w-28 rounded-lg" />
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { readonly rows?: number }) {
  const rowList = Array.from({ length: rows });

  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="bg-surface rounded-xl border border-border overflow-hidden"
    >
      <div className="p-4 bg-canvas-subtle border-b border-border flex items-center justify-between gap-4">
        <SkeletonPulse className="h-5 w-40" />
        <SkeletonPulse className="h-9 w-64 rounded-lg" />
      </div>
      <div className="divide-y divide-border-subtle">
        {rowList.map((_, idx) => (
          <div
            key={`skeleton-row-${idx}`}
            className="p-4 flex items-center justify-between gap-4"
          >
            <div className="space-y-2 flex-1">
              <SkeletonPulse className="h-4 w-1/3" />
              <SkeletonPulse className="h-3 w-1/4" />
            </div>
            <SkeletonPulse className="h-6 w-24 rounded-md" />
            <SkeletonPulse className="h-8 w-20 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkeletonDetail() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="max-w-6xl mx-auto space-y-8 animate-fade-in-up"
    >
      <div className="flex items-center justify-between gap-4">
        <SkeletonPulse className="h-9 w-32 rounded-xl" />
        <SkeletonPulse className="h-9 w-40 rounded-xl" />
      </div>
      <div className="bg-surface rounded-2xl p-8 border border-border space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-3">
            <SkeletonPulse className="h-8 w-72" />
            <SkeletonPulse className="h-4 w-96" />
          </div>
          <SkeletonPulse className="h-8 w-32 rounded-md" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6 border-t border-border">
          <SkeletonPulse className="h-20 rounded-xl" />
          <SkeletonPulse className="h-20 rounded-xl" />
          <SkeletonPulse className="h-20 rounded-xl" />
        </div>
      </div>
      <div className="space-y-4">
        <SkeletonPulse className="h-6 w-48" />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}

export function LoadingSpinner({
  size = "md",
  className = "",
}: {
  readonly size?: "sm" | "md" | "lg";
  readonly className?: string;
}) {
  const sizeClasses = {
    sm: "w-4 h-4 border-2",
    md: "w-6 h-6 border-2",
    lg: "w-10 h-10 border-3",
  }[size];

  return (
    <div
      role="status"
      aria-label="Cargando..."
      className={`inline-block animate-spin rounded-full border-trust border-t-transparent ${sizeClasses} ${className}`}
    >
      <span className="sr-only">Cargando...</span>
    </div>
  );
}
