"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, AlertTriangle, ArrowRight } from "lucide-react";
import { useI18n } from "@/shared/i18n/i18n-context";
import { useAuthStore } from "@/features/auth/stores/auth-store";

export default function GdprPage() {
  const { t, locale } = useI18n();
  const isEs = locale === "es";
  const copy = t.legalPages.gdpr;
  const { isAuthenticated } = useAuthStore();

  const sections = [
    { num: "01", title: copy.section1Title, content: copy.section1Content },
    { num: "02", title: copy.section2Title, content: copy.section2Content },
    { num: "03", title: copy.section3Title, content: copy.section3Content },
    { num: "04", title: copy.section4Title, content: copy.section4Content },
  ];

  return (
    <div className="bg-canvas text-ink py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.common.back}</span>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-[-0.02em]">
              {copy.title}
            </h1>
            <p className="text-sm text-ink-muted leading-relaxed">
              {copy.subtitle}
            </p>
          </div>
          <p className="text-[11px] uppercase tracking-[0.14em] text-ink-muted font-medium shrink-0">
            {copy.lastUpdated}
          </p>
        </div>

        <div className="px-4 py-3 rounded-xl bg-surface-elevated border border-border border-l-2 border-l-danger flex items-start gap-2.5">
          <AlertTriangle
            className="w-4 h-4 text-rose-400 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-xs text-ink-muted leading-relaxed">
            {copy.deleteNotice}
          </p>
        </div>

        <div className="bg-surface border border-border rounded-2xl shadow-soft overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 divide-border-subtle">
            {sections.map((section, idx) => (
              <section
                key={section.num}
                className={`p-6 space-y-2 ${
                  idx % 2 === 1 ? "md:border-l md:border-border-subtle" : ""
                } ${idx < 2 ? "md:border-b md:border-border-subtle" : ""}`}
              >
                <span className="text-xs font-mono text-ink-faint block">
                  {section.num}
                </span>
                <h2 className="text-sm sm:text-base font-semibold text-ink">
                  {section.title}
                </h2>
                <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                  {section.content}
                </p>
              </section>
            ))}
          </div>

          <div className="border-t border-border bg-canvas-subtle px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-xs text-ink-muted max-w-xl leading-relaxed">
              {isAuthenticated
                ? isEs
                  ? "Puedes desactivar tu cuenta al instante desde Seguridad y acceso, sin enviar correos."
                  : "You can permanently deactivate your account right from Security & access, with no emails needed."
                : isEs
                  ? "Para eliminar tu cuenta debes iniciar sesión primero. El proceso se hace directo dentro de la app, sin enviar correos."
                  : "Sign in first to manage or delete your account directly inside the app — no emails needed."}
            </p>
            <Link
              href={
                isAuthenticated
                  ? "/settings/security"
                  : "/login?next=%2Fsettings%2Fsecurity"
              }
              className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-primary hover:bg-primary-hover text-primary-ink text-xs font-medium whitespace-nowrap transition-colors shrink-0"
            >
              <span>
                {isAuthenticated
                  ? isEs
                    ? "Ir a Seguridad y acceso"
                    : "Go to Security & access"
                  : isEs
                    ? "Iniciar sesión para gestionar mi cuenta"
                    : "Sign in to manage my account"}
              </span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
