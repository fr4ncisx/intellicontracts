import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroActionButtons } from "@/features/navigation/components/HeroActionButtons";
import { ContractVerificationPreview } from "@/features/contracts/components/ContractVerificationPreview";
import { HeroContractShowcase } from "@/features/landing/components/HeroContractShowcase";
import { CompanyCarousel } from "@/features/landing/components/CompanyCarousel";
import { ParallaxLayer } from "@/features/landing/components/ParallaxLayer";
import { TrustStatement } from "@/shared/components/design-system";
import { fetchTemplates } from "@/features/contracts/services/templates.api";
import {
  getDictionary,
  getLocale,
  getLocalizedPageMetadata,
} from "@/shared/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return getLocalizedPageMetadata("home", "/");
}

export default async function HomePage() {
  const locale = await getLocale();
  const isEs = locale === "es";
  const [t, initialTemplates] = await Promise.all([
    getDictionary(),
    fetchTemplates(locale),
  ]);

  return (
    <div className="flex-1 bg-canvas text-ink flex flex-col overflow-x-clip">
      <section className="relative pt-10 pb-12 sm:pt-14 sm:pb-16 px-4 sm:px-6 lg:px-8 border-b border-border bg-canvas">
        <div className="relative max-w-7xl mx-auto grid grid-cols-1 xl:grid-cols-12 items-center gap-12 xl:gap-16">
          <ParallaxLayer
            speed={-0.08}
            maxOffset={40}
            className="xl:col-span-5 text-left space-y-6"
          >
            <p className="text-[11px] uppercase tracking-[0.16em] text-ink-muted font-medium">
              {t.hero.badge}
            </p>
            <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-semibold text-ink tracking-[-0.03em] leading-[1.06] max-w-xl">
              {t.hero.titleStart} {t.hero.titleHighlight} {t.hero.titleEnd}
            </h1>
            <p className="text-sm sm:text-base text-ink-muted max-w-lg leading-relaxed">
              {t.hero.subtitle}
            </p>
            <HeroActionButtons />
          </ParallaxLayer>

          <div className="xl:col-span-7 w-full max-w-2xl xl:max-w-none">
            <HeroContractShowcase />
          </div>
        </div>
      </section>

      <CompanyCarousel />

      <section
        id="templates"
        className="py-12 lg:py-16 px-4 sm:px-6 lg:px-8 border-b border-border bg-canvas scroll-mt-14"
      >
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="max-w-2xl space-y-3">
            <p className="text-[11px] uppercase tracking-[0.16em] text-ink-muted font-medium">
              {t.contractViewer.badge}
            </p>
            <h2 className="text-2xl sm:text-4xl font-semibold text-ink tracking-[-0.02em]">
              {t.contractViewer.title}
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              {t.contractViewer.subtitle}
            </p>
          </div>

          <ParallaxLayer speed={0.1} maxOffset={48}>
            <ContractVerificationPreview initialTemplates={initialTemplates} />
          </ParallaxLayer>
        </div>
      </section>

      <section
        id="features"
        className="py-12 lg:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-10 scroll-mt-14"
      >
        <div className="max-w-2xl space-y-3">
          <h2 className="text-2xl sm:text-4xl font-semibold text-ink tracking-[-0.02em] leading-tight">
            {t.landing.featuresTitle}
          </h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            {t.landing.featuresSubtitle}
          </p>
        </div>

        <ParallaxLayer
          speed={-0.06}
          maxOffset={36}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-5"
        >
          <div
            id="pagos"
            className="scroll-mt-24 lg:col-span-4 rounded-xl bg-surface border border-border p-6 sm:p-8 shadow-soft flex flex-col justify-between gap-6"
          >
            <div className="space-y-2 max-w-lg">
              <span className="text-xs font-mono text-ink-faint block">01</span>
              <h3 className="text-base sm:text-lg font-semibold text-ink">
                {t.landing.feature1Title}
              </h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                {t.landing.feature1Desc}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border-subtle text-xs">
              <div className="rounded-lg bg-canvas-subtle border border-border p-3 space-y-1">
                <span className="text-[11px] text-ink-faint block">
                  {isEs ? "Etapa 1" : "Stage 1"}
                </span>
                <span className="inline-flex items-center gap-1.5 text-ink font-medium">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                    aria-hidden="true"
                  />
                  {isEs ? "Pagado" : "Paid"}
                </span>
              </div>
              <div className="rounded-lg bg-canvas-subtle border border-border p-3 space-y-1">
                <span className="text-[11px] text-ink-faint block">
                  {isEs ? "Etapa 2" : "Stage 2"}
                </span>
                <span className="text-ink font-medium block">
                  {isEs ? "En curso" : "Active"}
                </span>
              </div>
              <div className="rounded-lg bg-canvas-subtle border border-border p-3 space-y-1">
                <span className="text-[11px] text-ink-faint block">
                  {isEs ? "Entrega" : "Handoff"}
                </span>
                <span className="text-ink-muted font-medium block">
                  {isEs ? "Al cobrar" : "On payment"}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-xl bg-surface border border-border p-6 sm:p-7 shadow-soft flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <span className="text-xs font-mono text-ink-faint block">02</span>
              <h3 className="text-base font-semibold text-ink">
                {t.landing.feature3Title}
              </h3>
              <p className="text-xs text-ink-muted leading-relaxed">
                {t.landing.feature3Desc}
              </p>
            </div>
            <div className="rounded-lg bg-canvas-subtle border border-border p-3 flex items-center justify-between text-xs">
              <span className="text-ink-faint">
                {isEs ? "Vista pública" : "Public view"}
              </span>
              <span className="font-mono tracking-widest text-ink-muted">
                ••••••
              </span>
            </div>
          </div>

          <div
            id="firma"
            className="scroll-mt-24 lg:col-span-2 rounded-xl bg-surface border border-border p-6 sm:p-7 shadow-soft flex flex-col justify-between gap-5"
          >
            <div className="space-y-2">
              <span className="text-xs font-mono text-ink-faint block">03</span>
              <h3 className="text-base font-semibold text-ink">
                {t.landing.feature4Title}
              </h3>
              <p className="text-xs text-ink-muted leading-relaxed">
                {t.landing.feature4Desc}
              </p>
            </div>
            <div className="rounded-lg bg-canvas-subtle border border-border px-3 py-2 flex items-center justify-center">
              <svg
                viewBox="0 0 180 34"
                className="w-full h-7"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12 24 C28 6, 44 30, 62 14 C74 4, 82 26, 98 16 C114 6, 128 24, 146 14 C154 10, 162 18, 168 15"
                  stroke="var(--color-accent)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          <div
            id="cambios"
            className="scroll-mt-24 lg:col-span-4 rounded-xl bg-surface border border-border p-6 sm:p-8 shadow-soft flex flex-col justify-between gap-6"
          >
            <div className="space-y-2 max-w-lg">
              <span className="text-xs font-mono text-ink-faint block">04</span>
              <h3 className="text-base sm:text-lg font-semibold text-ink">
                {t.landing.feature2Title}
              </h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                {t.landing.feature2Desc}
              </p>
            </div>
            <div className="rounded-lg bg-canvas-subtle border border-border px-4 py-3 flex items-center justify-between gap-4 text-xs">
              <span className="text-ink-muted truncate">
                {isEs
                  ? "Ajuste solicitado: Módulo de reportes extra (+$1,200)"
                  : "Change requested: Extra reporting module (+$1,200)"}
              </span>
              <span className="text-ink font-medium shrink-0">
                {isEs ? "Requiere tu OK" : "Needs your OK"}
              </span>
            </div>
          </div>

          <div className="lg:col-span-3 rounded-xl bg-surface border border-border p-6 sm:p-7 shadow-soft space-y-2">
            <span className="text-xs font-mono text-ink-faint block">05</span>
            <h3 className="text-base font-semibold text-ink">
              {t.landing.feature5Title}
            </h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              {t.landing.feature5Desc}
            </p>
          </div>

          <div className="lg:col-span-3 rounded-xl bg-surface border border-border p-6 sm:p-7 shadow-soft space-y-2">
            <span className="text-xs font-mono text-ink-faint block">06</span>
            <h3 className="text-base font-semibold text-ink">
              {t.landing.feature6Title}
            </h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              {t.landing.feature6Desc}
            </p>
          </div>
        </ParallaxLayer>

        <div className="pt-4">
          <TrustStatement
            title={t.landing.trustBannerTitle}
            description={t.landing.trustBannerDesc}
            verificationUrl="/verify"
            verificationLabel={t.landing.trustBannerAction}
          />
        </div>
      </section>

      <section className="py-12 lg:py-14 px-4 sm:px-6 lg:px-8 border-t border-border bg-canvas-subtle">
        <ParallaxLayer
          speed={0.08}
          maxOffset={32}
          className="max-w-7xl mx-auto"
        >
          <div className="border-t border-b border-border py-8 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-semibold text-ink tracking-[-0.02em] leading-tight">
                {t.landing.finalCtaTitle}
              </h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                {t.landing.finalCtaSubtitle}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <Link
                href="/register"
                className="group min-h-[46px] px-6 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-primary-ink font-medium text-sm whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust focus-visible:ring-offset-2 focus-visible:ring-offset-canvas-subtle flex items-center justify-center gap-2 select-none"
              >
                <span>{t.landing.finalCtaPrimary}</span>
                <ArrowRight
                  className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/verify"
                className="min-h-[46px] px-6 py-2.5 rounded-lg bg-surface hover:bg-surface-hover border border-ink-faint/35 hover:border-ink-faint/60 text-ink shadow-xs font-medium text-sm whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust focus-visible:ring-offset-2 focus-visible:ring-offset-canvas-subtle flex items-center justify-center select-none"
              >
                <span>{t.landing.finalCtaSecondary}</span>
              </Link>
            </div>
          </div>
        </ParallaxLayer>
      </section>
    </div>
  );
}
