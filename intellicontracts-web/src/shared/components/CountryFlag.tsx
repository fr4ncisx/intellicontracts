"use client";

import React from "react";
import * as Flags from "country-flag-icons/react/3x2";

interface CountryFlagProps {
  readonly isoCode?: string | null;
  readonly className?: string;
  readonly alt?: string;
}

export function CountryFlag({
  isoCode,
  className = "",
  alt,
}: CountryFlagProps) {
  const code = (isoCode || "").trim().toUpperCase();
  const FlagComponent = Flags[code as keyof typeof Flags];

  if (!FlagComponent) {
    return (
      <span
        className={`inline-flex items-center justify-center font-mono font-bold text-[9px] uppercase px-1 py-0.5 rounded bg-surface-elevated text-ink-muted border border-border leading-none select-none ${className}`}
        aria-hidden="true"
      >
        {code.slice(0, 2) || "UN"}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden rounded-[2px] shadow-xs shrink-0 w-5 h-3.5 border border-border ${className}`}
      title={alt || code}
    >
      <FlagComponent className="w-full h-full object-cover" />
    </span>
  );
}
