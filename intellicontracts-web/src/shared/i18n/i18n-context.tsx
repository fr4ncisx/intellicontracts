"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from "react";
import type { Locale, Dictionary } from "./types";
import { es } from "./locales/es";
import { en } from "./locales/en";

interface I18nContextValue {
  readonly locale: Locale;
  readonly setLocale: (loc: Locale) => void;
  readonly t: Dictionary;
}

const COOKIE_NAME = "NEXT_LOCALE";

const DICTIONARIES: Record<Locale, Dictionary> = {
  es,
  en,
};

const I18nContext = createContext<I18nContextValue | null>(null);

function detectBrowserLocale(): Locale {
  if (typeof window === "undefined") {
    return "es";
  }

  const cookieMatch = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${COOKIE_NAME}=`));
  if (cookieMatch) {
    const val = cookieMatch.split("=")[1];
    if (val === "es" || val === "en") {
      return val;
    }
  }

  const navLang = navigator.language?.toLowerCase() ?? "";
  if (navLang.startsWith("es")) {
    return "es";
  }
  if (navLang.startsWith("en")) {
    return "en";
  }

  return "es";
}

export function I18nProvider({
  children,
  initialLocale = "es",
}: {
  readonly children: ReactNode;
  readonly initialLocale?: Locale;
}) {
  const [locale, setLocale] = useState<Locale>(initialLocale);

  useEffect(() => {
    const detected = detectBrowserLocale();
    if (detected !== locale) {
      setLocale(detected);
    }
    if (typeof document !== "undefined") {
      document.documentElement.lang = detected;
    }
  }, []);

  const updateLocale = useCallback((newLocale: Locale) => {
    if (typeof document !== "undefined") {
      document.cookie = `${COOKIE_NAME}=${newLocale}; Path=/; Max-Age=31536000; SameSite=Lax`;
      document.documentElement.lang = newLocale;
    }
    setLocale(newLocale);
  }, []);

  const contextValue = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale: updateLocale,
      t: DICTIONARIES[locale] ?? es,
    }),
    [locale, updateLocale],
  );

  return (
    <I18nContext.Provider value={contextValue}>{children}</I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    return {
      locale: "es",
      setLocale: () => {},
      t: es,
    };
  }
  return context;
}
