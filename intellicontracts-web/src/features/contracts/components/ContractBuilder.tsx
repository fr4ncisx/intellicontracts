"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  FileCode2,
  Users,
  Milestone,
  ShieldCheck,
  PenTool,
  ArrowDown,
  Eye,
  ArrowRight,
} from "lucide-react";
import {
  getTemplatesByLocale,
  getCategoryLabel,
  type ContractTemplate,
} from "../templates/it-templates";
import { useContractDrafting } from "../hooks/useContractDrafting";
import { SignatureCanvas } from "../../signing/components/SignatureCanvas";
import { useI18n } from "@/shared/i18n/i18n-context";

export const ContractBuilder: React.FC = () => {
  const router = useRouter();
  const drafting = useContractDrafting();
  const { locale, t } = useI18n();
  const [activeStep, setActiveStep] = useState<number>(1);
  const [viewMode, setViewMode] = useState<"builder" | "preview">("builder");

  const availableTemplates = getTemplatesByLocale(locale);

  const scrollToStep = (stepNumber: number, elementId: string) => {
    setActiveStep(stepNumber);
    const elem = document.getElementById(elementId);
    if (elem) {
      elem.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const steps = [
    {
      id: 1,
      title: t.drafting.step1Title,
      shortTitle: t.drafting.step1Short,
      targetId: "step-1-template",
      icon: FileCode2,
    },
    {
      id: 2,
      title: t.drafting.step2Title,
      shortTitle: t.drafting.step2Short,
      targetId: "step-2-parties",
      icon: Users,
    },
    {
      id: 3,
      title: t.drafting.step3Title,
      shortTitle: t.drafting.step3Short,
      targetId: "step-3-milestones",
      icon: Milestone,
    },
    {
      id: 4,
      title: t.drafting.step4Title,
      shortTitle: t.drafting.step4Short,
      targetId: "step-4-clauses",
      icon: ShieldCheck,
    },
    {
      id: 5,
      title: t.drafting.step5Title,
      shortTitle: t.drafting.step5Short,
      targetId: "step-5-signature",
      icon: PenTool,
    },
  ];

  if (drafting.createdContractId) {
    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      (typeof window !== "undefined" ? window.location.origin : "");
    const signUrl = baseUrl
      ? `${baseUrl}/sign/${drafting.createdContractId}`
      : `/sign/${drafting.createdContractId}`;

    return (
      <div className="bg-surface border border-border rounded-2xl p-8 sm:p-12 shadow-sm max-w-2xl mx-auto text-center space-y-6 animate-fade-in-up">
        <div className="w-16 h-16 bg-surface-elevated border border-border text-emerald-400 rounded-2xl flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-10 h-10 text-emerald-400" />
        </div>
        <h2 className="text-3xl font-semibold text-white tracking-tight">
          {t.drafting.sealedSuccessTitle}
        </h2>
        <p className="text-ink-muted text-sm leading-relaxed">
          {t.drafting.sealedSuccessDesc}
        </p>

        <div className="bg-surface border border-border rounded-2xl p-5 text-left space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            {t.drafting.recipientLinkTitle}
          </span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={signUrl}
              className="w-full bg-canvas border border-border text-ink text-xs rounded-xl p-3 font-medium focus:outline-none"
            />
            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(signUrl)}
              className="px-4 py-3 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-bold rounded-xl shrink-0 shadow-sm transition cursor-pointer"
            >
              {t.drafting.copyLink}
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <button
            type="button"
            onClick={() =>
              router.push(`/contracts/${drafting.createdContractId}`)
            }
            className="px-6 py-3 bg-primary hover:bg-primary-hover text-primary-ink text-sm font-bold rounded-xl shadow-sm transition cursor-pointer"
          >
            {t.drafting.openDetails}
          </button>
          <button
            type="button"
            onClick={() => router.push("/contracts")}
            className="px-6 py-3 bg-surface-elevated hover:bg-surface-hover text-ink border border-border text-sm font-semibold rounded-xl transition cursor-pointer"
          >
            {t.drafting.backToDashboard}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      action={drafting.submitDraft}
      onSubmit={(e) => {
        e.preventDefault();
        drafting.submitDraft();
      }}
      noValidate
      className="min-h-[calc(100vh-5.5rem)] space-y-6 max-w-5xl mx-auto"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-surface border border-border">
          <button
            type="button"
            onClick={() => setViewMode("builder")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              viewMode === "builder"
                ? "bg-primary text-primary-ink shadow-xs"
                : "text-ink-muted hover:text-white"
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>
              {locale === "es" ? "Asistente de Redacción" : "Drafting Wizard"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("preview")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              viewMode === "preview"
                ? "bg-primary text-primary-ink shadow-xs"
                : "text-ink-muted hover:text-white"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>
              {locale === "es"
                ? "Previsualización Canónica"
                : "Canonical Preview"}
            </span>
          </button>
        </div>
      </div>

      {viewMode === "preview" ? (
        <div className="bg-surface rounded-2xl p-6 sm:p-10 border border-border shadow-sm space-y-8 animate-fade-in text-ink">
          <div className="border-b border-border pb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted block">
                {drafting.selectedTemplate?.category ?? "IT_SERVICES"}
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold text-white">
                {drafting.selectedTemplate?.title ?? t.drafting.agreementTitle}
              </h2>
            </div>
            <div className="text-right">
              <span className="text-xs text-ink-muted block font-medium">
                {locale === "es"
                  ? "Presupuesto Total Acordado"
                  : "Total Agreed Budget"}
              </span>
              <span className="text-xl sm:text-2xl font-semibold text-ink font-mono tabular-nums">
                $
                {drafting.totalAmount.toLocaleString(
                  locale === "es" ? "es-ES" : "en-US",
                )}{" "}
                {drafting.currency}
              </span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-surface-elevated border border-border space-y-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                {locale === "es"
                  ? "Prestador Tecnológico (Emisor)"
                  : "Technology Provider (Issuer)"}
              </span>
              <p className="text-sm font-bold text-white">
                {drafting.freelancerName ||
                  (locale === "es" ? "Por completar" : "To be completed")}
              </p>
              <p className="text-xs text-ink-muted font-mono">
                {drafting.freelancerEmail || "email@domain.com"}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-surface-elevated border border-border space-y-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                {locale === "es"
                  ? "Cliente / Contraparte"
                  : "Client / Counterparty"}
              </span>
              <p className="text-sm font-bold text-white">
                {drafting.clientName ||
                  (locale === "es" ? "Por completar" : "To be completed")}
              </p>
              <p className="text-xs text-ink-muted font-mono">
                {drafting.clientEmail || "client@domain.com"}
              </p>
              <p className="text-xs text-ink-faint font-mono">
                Tax ID: {drafting.clientTaxId || "N/A"}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              {locale === "es"
                ? "Cláusulas Canónicas y Garantías de Protección"
                : "Canonical Clauses & Protection Guarantees"}
            </h3>
            <div className="p-5 rounded-2xl bg-surface border border-border space-y-3 text-xs text-ink-muted leading-relaxed">
              <p>
                <strong>
                  1.{" "}
                  {locale === "es"
                    ? "Retención de Propiedad Intelectual y Código Fuente"
                    : "Intellectual Property & Source Code Holdback"}
                  :
                </strong>{" "}
                {locale === "es"
                  ? "La totalidad de los derechos morales y patrimoniales de explotación del software desarrollado, código fuente, ejecutables, diagramas y dependencias privativas, permanecerán bajo titularidad exclusiva del Prestador hasta la liquidación íntegra de la totalidad de los honorarios pactados."
                  : "All moral and economic exploitation rights of the developed software, source code, and binaries remain under exclusive ownership of the Provider until full settlement of all agreed milestone fees."}
              </p>
              <p>
                <strong>
                  2.{" "}
                  {locale === "es"
                    ? "Control Estricto de Alcance"
                    : "Scope Creep Protection"}
                  :
                </strong>{" "}
                {locale === "es"
                  ? "Cualquier solicitud de modificación técnica o adición de requerimientos que exceda el alcance estipulado requerirá una adenda formal firmada asimétricamente."
                  : "Any modification or addition of requirements exceeding the agreed scope requires a formal addendum signed asymmetrically."}
              </p>
              <p>
                <strong>
                  3.{" "}
                  {locale === "es"
                    ? "Aprobación Tácita de Entregables"
                    : "Tacit Milestone Acceptance"}
                  :
                </strong>{" "}
                {locale === "es"
                  ? `El Cliente dispondrá de un plazo de ${drafting.feedbackTimeoutHours} horas tras la entrega para reportar discrepancias fundamentadas. Transcurrido dicho plazo, se considerará formalmente aprobado.`
                  : `The Client has ${drafting.feedbackTimeoutHours} hours following deliverable submission to report substantiated discrepancies; otherwise it will be deemed tacitly approved.`}
              </p>
              <p>
                <strong>
                  4.{" "}
                  {locale === "es"
                    ? "No Repudio Criptográfico"
                    : "Cryptographic Non-Repudiation"}
                  :
                </strong>{" "}
                {locale === "es"
                  ? "Las partes otorgan plena validez legal a las firmas asimétricas generadas mediante el estándar W3C WebCrypto ECDSA P-256 y sellado de tiempo RFC 3161."
                  : "The parties grant full evidentiary validity to asymmetric signatures generated via W3C WebCrypto ECDSA P-256 standard and RFC 3161 timestamping."}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              {t.drafting.step3Title}
            </h3>
            <div className="space-y-2">
              {drafting.milestones.map((m, idx) => (
                <div
                  key={m.id || idx}
                  className="p-4 rounded-xl bg-surface border border-border flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <span className="font-bold text-white block">
                      {m.title}
                    </span>
                    <span className="text-ink-muted text-[11px] block">
                      {m.description}
                    </span>
                    <span className="text-ink-faint text-[10px] font-mono block">
                      {locale === "es"
                        ? "Criterio de Aceptación:"
                        : "Acceptance Criteria:"}{" "}
                      {m.deliverableCriteria}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-semibold text-ink text-sm tabular-nums">
                      $
                      {m.amount.toLocaleString(
                        locale === "es" ? "es-ES" : "en-US",
                      )}{" "}
                      {m.currency}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setViewMode("builder")}
              className="px-5 py-2.5 bg-surface hover:bg-surface-elevated text-ink-muted border border-border text-xs font-bold rounded-xl transition cursor-pointer"
            >
              {locale === "es" ? "Volver al Asistente" : "Back to Wizard"}
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode("builder");
                scrollToStep(5, "step-5-signature");
              }}
              className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-bold rounded-xl shadow-sm transition cursor-pointer flex items-center gap-1.5"
            >
              <span>
                {locale === "es"
                  ? "Proceder a la Firma"
                  : "Proceed to Signature"}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="sticky top-20 z-20 bg-surface rounded-2xl border border-border p-3 shadow-xl">
            <div className="grid grid-cols-5 gap-2">
              {steps.map((step) => {
                const Icon = step.icon;
                const isActive = activeStep === step.id;

                return (
                  <button
                    type="button"
                    key={step.id}
                    onClick={() => scrollToStep(step.id, step.targetId)}
                    className={`p-2.5 rounded-xl flex flex-col items-center text-center transition cursor-pointer border ${
                      isActive
                        ? "bg-surface-elevated border-primary text-white shadow-xs"
                        : "bg-canvas border-border text-ink-muted hover:text-white hover:border-border"
                    }`}
                  >
                    <div className="flex items-center gap-1 mb-0.5">
                      <Icon
                        className={`w-3.5 h-3.5 ${isActive ? "text-ink" : "text-ink-muted"}`}
                      />
                      <span className="text-xs font-bold hidden sm:inline">
                        {t.drafting.stepNumber} {step.id}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold truncate w-full hidden md:block">
                      {step.title}
                    </span>
                    <span className="text-[11px] font-semibold truncate w-full md:hidden">
                      {step.shortTitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            id="step-1-template"
            className="bg-surface rounded-2xl p-6 sm:p-8 border border-border shadow-sm space-y-6 scroll-mt-36"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-white">
                  {t.drafting.step1Title}
                </h3>
                <p className="text-xs text-ink-muted mt-1">
                  {t.drafting.step1Subtitle}
                </p>
              </div>
              <span className="text-[11px] font-mono font-medium uppercase tracking-wider text-ink-muted">
                W3C WebCrypto P-256
              </span>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              {availableTemplates.map((tmpl: ContractTemplate) => {
                const isSelected = drafting.selectedTemplate?.id === tmpl.id;
                const categoryLabel = getCategoryLabel(tmpl.category, locale);

                return (
                  <button
                    type="button"
                    key={tmpl.id}
                    onClick={() => drafting.setSelectedTemplate(tmpl)}
                    className={`p-5 rounded-2xl border text-left transition flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? "border-primary bg-surface-elevated shadow-xs"
                        : "border-border hover:border-ink-muted/40 bg-surface text-ink-muted"
                    }`}
                  >
                    <div>
                      <h4 className="text-sm font-bold text-white">
                        {tmpl.title}
                      </h4>
                      <p className="text-xs text-ink-muted mt-1.5 line-clamp-2">
                        {tmpl.description}
                      </p>
                    </div>
                    <span className="text-[11px] font-medium uppercase tracking-wider text-ink-faint mt-4 block">
                      {categoryLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => scrollToStep(2, "step-2-parties")}
                className="px-5 py-2.5 rounded-xl bg-surface-elevated hover:bg-surface-hover text-ink border border-border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <span>{t.drafting.step1Continue}</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            id="step-2-parties"
            className="bg-surface rounded-2xl p-6 sm:p-8 border border-border shadow-sm space-y-6 scroll-mt-36"
          >
            <div>
              <h3 className="text-xl font-semibold text-white">
                {t.drafting.step2Title}
              </h3>
              <p className="text-xs text-ink-muted mt-1">
                {t.drafting.step2Subtitle}
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4 bg-surface p-5 rounded-2xl border border-border">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted block">
                  {t.drafting.issuerTitle}
                </span>
                <div>
                  <label
                    htmlFor="freelancer-name"
                    className="text-xs font-semibold text-ink-muted block mb-1.5"
                  >
                    {t.drafting.issuerName}{" "}
                    <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="freelancer-name"
                    type="text"
                    required
                    placeholder="e.g. Alex Rivera (Lead Architect)"
                    value={drafting.freelancerName}
                    onChange={(e) => drafting.setFreelancerName(e.target.value)}
                    className="w-full bg-canvas border border-border rounded-xl p-2.5 text-xs text-ink placeholder-ink-faint focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-trust/30 transition"
                  />
                </div>
                <div>
                  <label
                    htmlFor="freelancer-email"
                    className="text-xs font-semibold text-ink-muted block mb-1.5"
                  >
                    {t.drafting.issuerEmail}{" "}
                    <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="freelancer-email"
                    type="email"
                    required
                    placeholder="e.g. alex.rivera@devvault.io"
                    value={drafting.freelancerEmail}
                    onChange={(e) =>
                      drafting.setFreelancerEmail(e.target.value)
                    }
                    className="w-full bg-canvas border border-border rounded-xl p-2.5 text-xs text-ink placeholder-ink-faint focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-trust/30 transition"
                  />
                </div>
              </div>

              <div className="space-y-4 bg-surface p-5 rounded-2xl border border-border">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted block">
                  {t.drafting.recipientTitle}
                </span>
                <div>
                  <label
                    htmlFor="client-name"
                    className="text-xs font-semibold text-ink-muted block mb-1.5"
                  >
                    {t.drafting.recipientName}{" "}
                    <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="client-name"
                    type="text"
                    required
                    placeholder="e.g. Acme Global Enterprises LLC"
                    value={drafting.clientName}
                    onChange={(e) => drafting.setClientName(e.target.value)}
                    className="w-full bg-canvas border border-border rounded-xl p-2.5 text-xs text-ink placeholder-ink-faint focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-trust/30 transition"
                  />
                </div>
                <div>
                  <label
                    htmlFor="client-email"
                    className="text-xs font-semibold text-ink-muted block mb-1.5"
                  >
                    {t.drafting.recipientEmail}{" "}
                    <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="client-email"
                    type="email"
                    required
                    placeholder="e.g. procurement@acmeglobal.com"
                    value={drafting.clientEmail}
                    onChange={(e) => drafting.setClientEmail(e.target.value)}
                    className="w-full bg-canvas border border-border rounded-xl p-2.5 text-xs text-ink placeholder-ink-faint focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-trust/30 transition"
                  />
                </div>
                <div>
                  <label
                    htmlFor="client-taxid"
                    className="text-xs font-semibold text-ink-muted block mb-1.5"
                  >
                    {t.drafting.recipientTaxId}{" "}
                    <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="client-taxid"
                    type="text"
                    required
                    placeholder="e.g. US-EIN-98-7654321"
                    value={drafting.clientTaxId}
                    onChange={(e) => drafting.setClientTaxId(e.target.value)}
                    className="w-full bg-canvas border border-border rounded-xl p-2.5 text-xs text-ink placeholder-ink-faint focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-trust/30 transition"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => scrollToStep(3, "step-3-milestones")}
                className="px-5 py-2.5 rounded-xl bg-surface-elevated hover:bg-surface-hover text-ink border border-border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <span>{t.drafting.step2Continue}</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            id="step-3-milestones"
            className="bg-surface rounded-2xl p-6 sm:p-8 border border-border shadow-sm space-y-6 scroll-mt-36"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold text-white">
                  {t.drafting.step3Title}
                </h3>
                <p className="text-xs text-ink-muted mt-1">
                  {t.drafting.step3Subtitle}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="currency-select"
                  className="text-xs font-semibold text-ink-muted"
                >
                  {t.drafting.currencyLabel}:
                </label>
                <select
                  id="currency-select"
                  value={drafting.currency}
                  onChange={(e) => drafting.setCurrency(e.target.value)}
                  className="text-xs font-semibold bg-surface border border-border text-white rounded-xl px-3 py-1.5 focus:outline-none"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="ARS">ARS ($)</option>
                  <option value="CLP">CLP ($)</option>
                  <option value="BRL">BRL (R$)</option>
                  <option value="MXN">MXN ($)</option>
                </select>
              </div>
            </div>

            <div className="space-y-4">
              {drafting.milestones.map((ms, index) => (
                <div
                  key={ms.id}
                  className="p-5 rounded-2xl border border-border bg-surface space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink-muted">
                      {t.drafting.milestoneNumber} #{index + 1}
                    </span>
                    {drafting.milestones.length > 1 && (
                      <button
                        type="button"
                        onClick={() => drafting.removeMilestone(ms.id)}
                        className="text-xs font-semibold text-rose-400 hover:text-rose-300 transition cursor-pointer"
                      >
                        {t.drafting.removeMilestoneBtn}
                      </button>
                    )}
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`ms-title-${ms.id}`}
                        className="text-xs text-ink-muted block mb-1"
                      >
                        {t.drafting.milestoneScopeLabel}{" "}
                        <span className="text-rose-400">*</span>
                      </label>
                      <input
                        id={`ms-title-${ms.id}`}
                        type="text"
                        required
                        value={ms.title}
                        onChange={(e) =>
                          drafting.updateMilestone(
                            ms.id,
                            "title",
                            e.target.value,
                          )
                        }
                        className="w-full bg-canvas border border-border rounded-xl p-2.5 text-xs text-ink placeholder-ink-faint focus:outline-none focus:border-border-focus"
                        placeholder="e.g., Final Architecture Design & CI/CD Pipeline"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`ms-amount-${ms.id}`}
                        className="text-xs text-ink-muted block mb-1"
                      >
                        {t.drafting.milestoneAmountLabel} ({drafting.currency}){" "}
                        <span className="text-rose-400">*</span>
                      </label>
                      <input
                        id={`ms-amount-${ms.id}`}
                        type="number"
                        min="1"
                        required
                        value={ms.amount}
                        onChange={(e) =>
                          drafting.updateMilestone(
                            ms.id,
                            "amount",
                            Number(e.target.value),
                          )
                        }
                        className="w-full bg-canvas border border-border rounded-xl p-2.5 text-xs text-ink focus:outline-none focus:border-border-focus"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`ms-desc-${ms.id}`}
                      className="text-xs text-ink-muted block mb-1"
                    >
                      {t.drafting.milestoneCriteriaLabel}
                    </label>
                    <textarea
                      id={`ms-desc-${ms.id}`}
                      rows={2}
                      value={ms.description}
                      onChange={(e) =>
                        drafting.updateMilestone(
                          ms.id,
                          "description",
                          e.target.value,
                        )
                      }
                      className="w-full bg-canvas border border-border rounded-xl p-2.5 text-xs text-ink placeholder-ink-faint focus:outline-none focus:border-border-focus"
                      placeholder="Objective acceptance checklist required for sign-off..."
                    />
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={drafting.addMilestone}
                className="w-full py-3 border-2 border-dashed border-border hover:border-border-focus rounded-2xl text-xs font-bold text-ink-muted hover:text-white transition cursor-pointer"
              >
                + {t.drafting.addMilestoneBtn}
              </button>

              <div className="flex justify-end pt-2">
                <div className="text-right">
                  <span className="text-xs text-ink-muted block">
                    {t.drafting.totalAgreementValue}
                  </span>
                  <span className="text-2xl font-semibold text-ink tabular-nums">
                    {drafting.totalAmount.toLocaleString("en-US")}{" "}
                    {drafting.currency}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => scrollToStep(4, "step-4-clauses")}
                className="px-5 py-2.5 rounded-xl bg-surface-elevated hover:bg-surface-hover text-ink border border-border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <span>{t.drafting.step3Continue}</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            id="step-4-clauses"
            className="bg-surface rounded-2xl p-6 sm:p-8 border border-border shadow-sm space-y-6 scroll-mt-36"
          >
            <div>
              <h3 className="text-xl font-semibold text-white">
                {t.drafting.step4Title}
              </h3>
              <p className="text-xs text-ink-muted mt-1">
                {t.drafting.step4Subtitle}
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-3.5 bg-surface-elevated border border-border rounded-xl text-xs text-ink space-y-1">
                <span className="font-bold block">
                  {t.drafting.bannerGuaranteesTitle}
                </span>
                <p className="text-[11px] text-ink-muted">
                  {t.drafting.bannerGuaranteesDesc}
                </p>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-2xl border border-border bg-surface hover:bg-surface transition">
                <input
                  id="ip-holdback"
                  type="checkbox"
                  checked={drafting.ipHoldback}
                  onChange={(e) => drafting.setIpHoldback(e.target.checked)}
                  className="h-4 w-4 mt-1 text-primary rounded border-border focus:ring-trust/30 cursor-pointer"
                />
                <label htmlFor="ip-holdback" className="cursor-pointer">
                  <span className="text-xs font-bold text-white block">
                    {t.drafting.ipHoldbackTitle}
                  </span>
                  <p className="text-xs text-ink-muted mt-1">
                    {t.drafting.ipHoldbackDesc}
                  </p>
                  <span className="text-[11px] text-ink-faint mt-1.5 block font-medium">
                    {t.drafting.ipHoldbackProtect}
                  </span>
                </label>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-2xl border border-border bg-surface hover:bg-surface transition">
                <input
                  id="scope-creep-protection"
                  type="checkbox"
                  checked={drafting.scopeCreepProtection}
                  onChange={(e) =>
                    drafting.setScopeCreepProtection(e.target.checked)
                  }
                  className="h-4 w-4 mt-1 text-primary rounded border-border focus:ring-trust/30 cursor-pointer"
                />
                <label
                  htmlFor="scope-creep-protection"
                  className="cursor-pointer"
                >
                  <span className="text-xs font-bold text-white block">
                    {t.drafting.scopeCreepTitle}
                  </span>
                  <p className="text-xs text-ink-muted mt-1">
                    {t.drafting.scopeCreepDesc}
                  </p>
                  <span className="text-[11px] text-ink-faint mt-1.5 block font-medium">
                    {t.drafting.scopeCreepProtect}
                  </span>
                </label>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label
                    htmlFor="feedback-timeout"
                    className="text-xs font-semibold text-ink-muted block mb-1.5"
                  >
                    {t.drafting.feedbackTimeoutLabel}
                  </label>
                  <select
                    id="feedback-timeout"
                    value={drafting.feedbackTimeoutHours}
                    onChange={(e) =>
                      drafting.setFeedbackTimeoutHours(Number(e.target.value))
                    }
                    className="w-full bg-canvas border border-border rounded-xl p-2.5 text-xs text-ink focus:outline-none focus:border-border-focus"
                  >
                    <option value={48}>48 Hours (2 Business Days)</option>
                    <option value={72}>
                      72 Hours (3 Business Days - Recommended)
                    </option>
                    <option value={120}>120 Hours (5 Business Days)</option>
                  </select>
                  <span className="text-[10px] text-ink-muted mt-1 block">
                    {t.drafting.feedbackTimeoutDesc}
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="expires-hours"
                    className="text-xs font-semibold text-ink-muted block mb-1.5"
                  >
                    {t.drafting.validityWindowLabel}
                  </label>
                  <select
                    id="expires-hours"
                    value={drafting.expiresInHours}
                    onChange={(e) =>
                      drafting.setExpiresInHours(Number(e.target.value))
                    }
                    className="w-full bg-canvas border border-border rounded-xl p-2.5 text-xs text-ink focus:outline-none focus:border-border-focus"
                  >
                    <option value={72}>72 Hours (3 Days)</option>
                    <option value={168}>168 Hours (7 Days - Standard)</option>
                    <option value={336}>336 Hours (14 Days)</option>
                  </select>
                  <span className="text-[10px] text-ink-muted mt-1 block">
                    {t.drafting.validityWindowDesc}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => scrollToStep(5, "step-5-signature")}
                className="px-5 py-2.5 rounded-xl bg-surface-elevated hover:bg-surface-hover text-ink border border-border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <span>{t.drafting.step4Continue}</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            id="step-5-signature"
            className="bg-surface rounded-2xl p-6 sm:p-8 border border-border shadow-sm space-y-6 scroll-mt-36"
          >
            <div>
              <span className="text-[11px] font-medium text-ink-muted uppercase tracking-[0.14em] block">
                {t.drafting.dualLayerBadge}
              </span>
              <h3 className="text-xl font-semibold text-white mt-1">
                {t.drafting.step5Title}
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">
                {t.drafting.step5Subtitle}
              </p>
            </div>

            {drafting.visualSignature ? (
              <div className="p-5 bg-surface-elevated border border-border border-l-2 border-l-success rounded-2xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <img
                    src={drafting.visualSignature.dataUrl}
                    alt="Captured Signature"
                    className="h-12 max-w-44 object-contain bg-surface border border-border rounded-xl px-2"
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{t.drafting.signatureBound}</span>
                    </span>
                    <span className="text-[10px] font-mono text-ink-muted break-all font-medium block mt-0.5">
                      SHA-256: {drafting.visualSignature.hashSha256}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => drafting.setVisualSignature(null)}
                  className="px-3 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink bg-surface hover:bg-surface-hover border border-border rounded-xl transition cursor-pointer shrink-0"
                >
                  {t.drafting.clearRedraw}
                </button>
              </div>
            ) : (
              <SignatureCanvas
                onSignatureCaptured={(dataUrl, hashSha256) =>
                  drafting.setVisualSignature({ dataUrl, hashSha256 })
                }
              />
            )}
          </div>

          {drafting.statusMessage && (
            <div className="p-4 bg-surface-elevated border border-border text-ink text-xs font-medium rounded-2xl">
              {drafting.statusMessage}
            </div>
          )}

          {drafting.errorMessage && (
            <div
              role="alert"
              className="p-4 bg-surface-elevated border border-border border-l-2 border-l-danger text-ink text-xs font-semibold rounded-2xl"
            >
              {drafting.errorMessage}
            </div>
          )}

          <div className="bg-surface rounded-2xl p-6 border border-border space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t.drafting.summaryTitle}
            </h4>
            <div className="grid sm:grid-cols-3 gap-4 text-xs">
              <div className="bg-surface-elevated p-4 rounded-2xl border border-border space-y-1">
                <span className="text-ink-muted block font-medium">
                  {t.drafting.summaryParties}
                </span>
                <p className="text-white font-bold truncate">
                  {drafting.freelancerName || "Emisor"} ➔{" "}
                  {drafting.clientName || "Cliente"}
                </p>
              </div>
              <div className="bg-surface-elevated p-4 rounded-2xl border border-border space-y-1">
                <span className="text-ink-muted block font-medium">
                  {t.drafting.summaryMilestones}
                </span>
                <p className="text-ink font-bold">
                  {drafting.milestones.length} {t.drafting.milestoneNumber} (
                  {drafting.totalAmount.toLocaleString(
                    locale === "es" ? "es-ES" : "en-US",
                  )}{" "}
                  {drafting.currency})
                </p>
              </div>
              <div className="bg-surface-elevated p-4 rounded-2xl border border-border space-y-1">
                <span className="text-ink-muted block font-medium">
                  {t.drafting.summaryGuarantees}
                </span>
                <p className="text-ink font-semibold truncate">
                  {drafting.ipHoldback ? t.drafting.summaryIpHoldback : ""}{" "}
                  {drafting.scopeCreepProtection
                    ? t.drafting.summaryScopeControl
                    : ""}
                </p>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={drafting.isPending}
            className="w-full py-4 rounded-2xl bg-primary hover:bg-primary-hover text-primary-ink font-bold shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            {drafting.isPending ? (
              <>
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>{t.drafting.sealingProgress}</span>
              </>
            ) : (
              <span>{t.drafting.sealAndPublishBtn}</span>
            )}
          </button>
        </>
      )}
    </form>
  );
};
