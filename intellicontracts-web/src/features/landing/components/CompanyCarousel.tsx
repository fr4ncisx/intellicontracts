"use client";

import { useI18n } from "@/shared/i18n/i18n-context";

interface PartnerBrand {
  readonly id: string;
  readonly name: string;
  readonly glyph:
    "square" | "diamond" | "bars" | "circle" | "grid" | "hex" | "slash";
}

const FICTITIOUS_COMPANIES: readonly PartnerBrand[] = [
  { id: "kestrel", name: "Kestrel Labs", glyph: "diamond" },
  { id: "northstar", name: "Northstar Dev", glyph: "square" },
  { id: "vektor", name: "Vektor Studio", glyph: "slash" },
  { id: "boreal", name: "Boreal Systems", glyph: "bars" },
  { id: "monolith", name: "Monolith Works", glyph: "grid" },
  { id: "solis", name: "Solis Cloud", glyph: "circle" },
  { id: "cinder", name: "Cinder Digital", glyph: "hex" },
];

function BrandGlyph({ glyph }: { readonly glyph: PartnerBrand["glyph"] }) {
  switch (glyph) {
    case "diamond":
      return (
        <svg
          className="w-4 h-4 shrink-0"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M8 1.5L14.5 8L8 14.5L1.5 8L8 1.5Z"
            stroke="currentColor"
            strokeWidth="1.4"
          />
        </svg>
      );
    case "square":
      return (
        <svg
          className="w-4 h-4 shrink-0"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="2.5"
            y="2.5"
            width="11"
            height="11"
            rx="2"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <rect x="6" y="6" width="4" height="4" fill="currentColor" />
        </svg>
      );
    case "slash":
      return (
        <svg
          className="w-4 h-4 shrink-0"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 13L10 3M9 13L13 6"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case "bars":
      return (
        <svg
          className="w-4 h-4 shrink-0"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M3 4H13M3 8H10M3 12H13"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case "grid":
      return (
        <svg
          className="w-4 h-4 shrink-0"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="2.5"
            y="2.5"
            width="4.5"
            height="4.5"
            rx="1"
            fill="currentColor"
          />
          <rect
            x="9"
            y="2.5"
            width="4.5"
            height="4.5"
            rx="1"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <rect
            x="2.5"
            y="9"
            width="4.5"
            height="4.5"
            rx="1"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <rect
            x="9"
            y="9"
            width="4.5"
            height="4.5"
            rx="1"
            fill="currentColor"
          />
        </svg>
      );
    case "circle":
      return (
        <svg
          className="w-4 h-4 shrink-0"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="8"
            cy="8"
            r="5.5"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <circle cx="8" cy="8" r="2" fill="currentColor" />
        </svg>
      );
    case "hex":
      return (
        <svg
          className="w-4 h-4 shrink-0"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M8 1.5L13.5 4.75V11.25L8 14.5L2.5 11.25V4.75L8 1.5Z"
            stroke="currentColor"
            strokeWidth="1.4"
          />
        </svg>
      );
  }
}

export function CompanyCarousel() {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const track = [...FICTITIOUS_COMPANIES, ...FICTITIOUS_COMPANIES];

  return (
    <section
      aria-label={
        isEs
          ? "Equipos que confían en IntelliContracts"
          : "Teams that trust IntelliContracts"
      }
      className="border-b border-border bg-canvas-subtle py-5 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-3">
        <p className="text-[11px] uppercase tracking-[0.16em] text-ink-faint text-center">
          {isEs
            ? "Usado por estudios y equipos de software independientes"
            : "Trusted by independent software studios & product teams"}
        </p>
      </div>

      <div className="relative flex overflow-hidden select-none">
        <div className="flex w-max items-center gap-12 pr-12 animate-marquee">
          {track.map((company, idx) => (
            <div
              key={`${company.id}-${idx}`}
              aria-hidden={idx >= FICTITIOUS_COMPANIES.length}
              className="flex items-center gap-2.5 text-ink-muted/80 hover:text-ink transition-colors shrink-0"
            >
              <BrandGlyph glyph={company.glyph} />
              <span className="text-sm font-medium tracking-tight whitespace-nowrap">
                {company.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
