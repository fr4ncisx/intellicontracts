import { cookies } from "next/headers";
import type { Metadata } from "next";
import { es } from "./locales/es";
import { en } from "./locales/en";
import type { Dictionary, Locale } from "./types";

export async function getLocale(): Promise<Locale> {
  try {
    const cookieStore = await cookies();
    const locale = cookieStore.get("NEXT_LOCALE")?.value as Locale | undefined;
    return locale === "en" ? "en" : "es";
  } catch {
    return "es";
  }
}

export async function getDictionary(): Promise<Dictionary> {
  const locale = await getLocale();
  return locale === "en" ? en : es;
}

export async function getLocalizedPageMetadata(
  titleKey: keyof Dictionary["titles"],
  canonicalPath?: string,
  descriptionOverride?: string,
  robots?: Metadata["robots"],
): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  const defaultDescription =
    locale === "en"
      ? "Verifiable digital agreements for software engineers, IT consultants, and tech companies. Source code holdback until full settlement and legally binding digital signatures."
      : "Contratos digitales verificables para desarrolladores, consultores y empresas de tecnología. Retención de código fuente hasta liquidación total y firmas con validez legal.";

  return {
    title: t.titles[titleKey],
    description: descriptionOverride ?? defaultDescription,
    alternates: canonicalPath ? { canonical: canonicalPath } : undefined,
    robots,
  };
}
