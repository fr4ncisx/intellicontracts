import type { Metadata } from "next";
import "./globals.css";
import { I18nProvider } from "@/shared/i18n/i18n-context";
import { AppShell } from "@/features/navigation/components/AppShell";
import { DocumentTitleSync } from "@/shared/components/DocumentTitleSync";
import { GlobalErrorBoundary } from "@/shared/components/GlobalErrorBoundary";
import { getLocale, getDictionary } from "@/shared/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getDictionary();
  const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `IntelliContracts -- ${t.titles.home}`,
      template: "IntelliContracts -- %s",
    },
    description:
      locale === "en"
        ? "Verifiable digital agreements for software engineers, IT consultants, and tech companies. Source code holdback until full settlement and legally binding digital signatures."
        : "Contratos digitales verificables para desarrolladores, consultores y empresas de tecnología. Retención de código fuente hasta liquidación total y firmas con validez legal.",
    keywords:
      locale === "en"
        ? [
            "software contracts",
            "IT agreements",
            "freelance development",
            "source code holdback",
            "escrow payment guarantee",
            "digital signature",
            "tech contracts",
          ]
        : [
            "contratos de software",
            "acuerdos IT",
            "desarrollo freelance",
            "retención de código",
            "garantía de pago",
            "firma digital",
            "contratos tecnológicos",
          ],
    authors: [{ name: "IntelliContracts Architecture Team" }],
    creator: "IntelliContracts",
    publisher: "IntelliContracts",
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    alternates: {
      canonical: "./",
    },
    icons: {
      icon: "/brand/intelli-logo-symbol.webp?v=2",
      shortcut: "/brand/intelli-logo-symbol.webp?v=2",
      apple: "/brand/intelli-logo-symbol.webp?v=2",
    },
    openGraph: {
      type: "website",
      locale: locale === "en" ? "en_US" : "es_ES",
      url: siteUrl,
      siteName: "IntelliContracts",
      title: `IntelliContracts -- ${t.titles.home}`,
      description:
        locale === "en"
          ? "Verifiable digital agreements for software engineers, IT consultants, and tech companies. Source code holdback until full settlement and legally binding digital signatures."
          : "Contratos digitales verificables para desarrolladores, consultores y empresas de tecnología. Retención de código fuente hasta liquidación total y firmas con validez legal.",
    },
    twitter: {
      card: "summary_large_image",
      title: `IntelliContracts -- ${t.titles.home}`,
      description:
        locale === "en"
          ? "Verifiable digital agreements for software engineers, IT consultants, and tech companies. Source code holdback until full settlement and legally binding digital signatures."
          : "Contratos digitales verificables para desarrolladores, consultores y empresas de tecnología. Retención de código fuente hasta liquidación total y firmas con validez legal.",
      creator: "@intellicontracts",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

interface RootLayoutProps {
  readonly children: React.ReactNode;
}

export default async function RootLayout({ children }: RootLayoutProps) {
  const locale = await getLocale();

  return (
    <html lang={locale} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="antialiased bg-canvas text-ink min-h-screen flex flex-col selection:bg-trust/20 selection:text-ink">
        <GlobalErrorBoundary>
          <I18nProvider initialLocale={locale}>
            <DocumentTitleSync />
            <AppShell>{children}</AppShell>
          </I18nProvider>
        </GlobalErrorBoundary>
      </body>
    </html>
  );
}
