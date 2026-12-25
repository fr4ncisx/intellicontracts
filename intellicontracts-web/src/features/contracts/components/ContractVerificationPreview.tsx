"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/shared/i18n/i18n-context";
import type { BackendContractTemplate } from "../services/templates.api";

interface ViewerTemplateCard {
  readonly id: string;
  readonly tabLabel: string;
  readonly contractTitle: string;
  readonly scopeSummary: string;
  readonly totalValue: string;
  readonly milestone1Name: string;
  readonly milestone1Amount: string;
  readonly milestone2Name: string;
  readonly milestone2Amount: string;
  readonly protectionHighlight: string;
  readonly scopeCreepHighlight: string;
}

interface ContractVerificationPreviewProps {
  readonly initialTemplates?: readonly BackendContractTemplate[];
}

export const ContractVerificationPreview: React.FC<
  ContractVerificationPreviewProps
> = ({ initialTemplates }) => {
  const { t, locale } = useI18n();
  const isEs = locale === "es";
  const [selectedIndex, setSelectedIndex] = useState(0);

  const fallbackTemplates: readonly ViewerTemplateCard[] =
    t.contractViewer.templates.map((tpl) => ({
      id: tpl.id,
      tabLabel: tpl.tabLabel,
      contractTitle: tpl.contractTitle,
      scopeSummary: tpl.clause1Text,
      totalValue: tpl.totalValue,
      milestone1Name: tpl.milestone1Name,
      milestone1Amount: tpl.milestone1Amount,
      milestone2Name: tpl.milestone2Name,
      milestone2Amount: tpl.milestone2Amount,
      protectionHighlight: tpl.clause1Text,
      scopeCreepHighlight: tpl.clause3Text,
    }));

  const templates: readonly ViewerTemplateCard[] =
    initialTemplates && initialTemplates.length > 0
      ? initialTemplates.map((bt, idx) => {
          const fallback = fallbackTemplates[idx] || fallbackTemplates[0];
          return {
            id: bt.id,
            tabLabel: bt.title,
            contractTitle: bt.title,
            scopeSummary: bt.summary || fallback.scopeSummary,
            totalValue: fallback.totalValue,
            milestone1Name:
              bt.defaultMilestones[0]?.title || fallback.milestone1Name,
            milestone1Amount: fallback.milestone1Amount,
            milestone2Name:
              bt.defaultMilestones[1]?.title || fallback.milestone2Name,
            milestone2Amount: fallback.milestone2Amount,
            protectionHighlight: fallback.protectionHighlight,
            scopeCreepHighlight: fallback.scopeCreepHighlight,
          };
        })
      : fallbackTemplates;

  const activeTemplate = templates[selectedIndex] || templates[0];

  useEffect(() => {
    const selectByKey = (templateKey: string | null) => {
      if (!templateKey) return;
      const idx = templates.findIndex(
        (tpl, i) =>
          tpl.id === templateKey ||
          t.contractViewer.templates[i]?.id === templateKey,
      );
      if (idx >= 0) {
        setSelectedIndex(idx);
      }
    };

    const params = new URLSearchParams(window.location.search);
    selectByKey(params.get("template"));

    const handleSelectTemplate = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      selectByKey(detail);
    };

    window.addEventListener(
      "intellicontracts:select-template",
      handleSelectTemplate,
    );
    return () => {
      window.removeEventListener(
        "intellicontracts:select-template",
        handleSelectTemplate,
      );
    };
  }, [templates, t.contractViewer.templates]);

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label={t.contractViewer.title}
        className="flex items-center gap-6 overflow-x-auto border-b border-border"
      >
        {templates.map((tpl, idx) => {
          const isActive = idx === selectedIndex;
          return (
            <button
              key={tpl.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedIndex(idx)}
              className={`pb-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                isActive
                  ? "border-ink text-ink"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              {tpl.tabLabel}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl bg-surface border border-border shadow-soft overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border">
          <div className="lg:col-span-7 p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <h3 className="text-lg sm:text-xl font-semibold text-ink tracking-tight">
                {activeTemplate.contractTitle}
              </h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                {activeTemplate.scopeSummary}
              </p>
            </div>

            <div className="space-y-4 pt-2 border-t border-border-subtle">
              <div className="space-y-1">
                <p className="text-xs font-medium text-ink">
                  {isEs
                    ? "Protección de entrega y propiedad"
                    : "Delivery & ownership protection"}
                </p>
                <p className="text-xs text-ink-muted leading-relaxed">
                  {activeTemplate.protectionHighlight}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-ink">
                  {isEs
                    ? "Control de cambios fuera de presupuesto"
                    : "Protection against unpaid extra work"}
                </p>
                <p className="text-xs text-ink-muted leading-relaxed">
                  {activeTemplate.scopeCreepHighlight}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 p-6 sm:p-8 bg-canvas-subtle flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-border pb-3">
                <span className="text-xs text-ink-muted">
                  {isEs
                    ? "Ejemplo de pagos por etapa"
                    : "Example stage payments"}
                </span>
                <span className="text-base font-semibold text-ink tabular-nums">
                  {activeTemplate.totalValue}
                </span>
              </div>

              <div className="divide-y divide-border-subtle">
                <div className="py-3 flex items-start justify-between gap-4 text-xs">
                  <div className="space-y-0.5">
                    <span className="text-ink font-medium block">
                      {isEs ? "Etapa 1" : "Stage 1"}
                    </span>
                    <span className="text-ink-muted block">
                      {activeTemplate.milestone1Name}
                    </span>
                  </div>
                  <span className="text-ink font-medium tabular-nums shrink-0">
                    {activeTemplate.milestone1Amount}
                  </span>
                </div>

                <div className="py-3 flex items-start justify-between gap-4 text-xs">
                  <div className="space-y-0.5">
                    <span className="text-ink font-medium block">
                      {isEs ? "Etapa 2" : "Stage 2"}
                    </span>
                    <span className="text-ink-muted block">
                      {activeTemplate.milestone2Name}
                    </span>
                  </div>
                  <span className="text-ink font-medium tabular-nums shrink-0">
                    {activeTemplate.milestone2Amount}
                  </span>
                </div>
              </div>
            </div>

            <Link
              href="/contracts/new"
              className="group w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-primary-ink text-xs font-medium whitespace-nowrap transition-colors flex items-center justify-center gap-2"
            >
              <span>
                {isEs
                  ? "Usar este modelo gratis"
                  : "Use this template for free"}
              </span>
              <ArrowRight
                className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
