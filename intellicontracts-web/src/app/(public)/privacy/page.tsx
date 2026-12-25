"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useI18n } from "@/shared/i18n/i18n-context";

export default function PrivacyPage() {
  const { t } = useI18n();
  const copy = t.legalPages.privacy;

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
        </div>
      </div>
    </div>
  );
}
