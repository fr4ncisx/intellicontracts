"use client";

import React, { startTransition } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "../i18n/i18n-context";
import { CountryFlag } from "./CountryFlag";

export function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();
  const router = useRouter();

  const handleSetLocale = (newLocale: "en" | "es") => {
    if (newLocale === locale) {
      return;
    }
    setLocale(newLocale);
    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <div
      className="relative inline-flex items-center rounded-md border border-border bg-surface p-0.5 shrink-0"
      aria-label="Seleccionar idioma / Select language"
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded bg-surface-hover transition-transform duration-200 ease-out ${
          locale === "en" ? "translate-x-full" : "translate-x-0"
        }`}
      />
      <button
        type="button"
        onClick={() => handleSetLocale("es")}
        aria-pressed={locale === "es"}
        aria-label="Español"
        title="Español"
        className={`relative z-10 inline-flex items-center justify-center px-2 py-1 rounded transition-opacity duration-200 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust ${
          locale === "es" ? "opacity-100" : "opacity-50 hover:opacity-85"
        }`}
      >
        <CountryFlag isoCode="ES" alt="Español" className="w-[18px] h-3" />
      </button>
      <button
        type="button"
        onClick={() => handleSetLocale("en")}
        aria-pressed={locale === "en"}
        aria-label="English"
        title="English"
        className={`relative z-10 inline-flex items-center justify-center px-2 py-1 rounded transition-opacity duration-200 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust ${
          locale === "en" ? "opacity-100" : "opacity-50 hover:opacity-85"
        }`}
      >
        <CountryFlag isoCode="US" alt="English" className="w-[18px] h-3" />
      </button>
    </div>
  );
}
