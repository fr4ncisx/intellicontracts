"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuthStore } from "@/features/auth/stores/auth-store";
import { useI18n } from "@/shared/i18n/i18n-context";

export function HeroActionButtons() {
  const { isAuthenticated, user } = useAuthStore();
  const { t } = useI18n();

  if (isAuthenticated && user) {
    return (
      <div className="flex flex-col sm:flex-row items-center justify-center xl:justify-start pt-4 w-full sm:w-auto gap-3.5">
        <Link
          href="/contracts"
          className="group w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-primary-ink font-medium text-sm whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust focus-visible:ring-offset-2 focus-visible:ring-offset-canvas flex items-center justify-center gap-2 select-none"
        >
          <span>{t.nav.dashboard}</span>
          <ArrowRight
            className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
            aria-hidden="true"
          />
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center xl:justify-start pt-4 w-full sm:w-auto gap-3.5">
      <Link
        href="/register"
        className="group w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-primary-ink font-medium text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust focus-visible:ring-offset-2 focus-visible:ring-offset-canvas flex items-center justify-center gap-2 select-none"
      >
        <span>{t.hero.ctaPrimary}</span>
        <ArrowRight
          className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
          aria-hidden="true"
        />
      </Link>
      <Link
        href="/how-it-works"
        className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-lg bg-surface hover:bg-surface-hover border border-ink-faint/35 hover:border-ink-faint/60 text-ink shadow-xs font-medium text-sm whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust focus-visible:ring-offset-2 focus-visible:ring-offset-canvas flex items-center justify-center select-none"
      >
        <span>{t.hero.ctaSecondary}</span>
      </Link>
    </div>
  );
}
