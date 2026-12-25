"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { FileText, ArrowRight, KeyRound, X } from "lucide-react";
import { listContracts, type ContractDetail } from "../services/contract-api";
import { SkeletonTable } from "@/shared/components/LoadingSkeleton";
import { StatusBadge } from "@/shared/components/design-system";
import { useI18n } from "@/shared/i18n/i18n-context";
import type { Dictionary } from "@/shared/i18n/types";

function extractString(val: unknown): string {
  if (typeof val === "string") return val;
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  if (val && typeof val === "object") {
    const record = val as { readonly value?: unknown };
    if (typeof record.value === "string") return record.value;
    if (typeof record.value === "number" || typeof record.value === "boolean")
      return String(record.value);
  }
  return "";
}

function getStatusBadge(status: string, t: Dictionary) {
  const norm = status.toUpperCase();
  switch (norm) {
    case "FULLY_SIGNED":
      return (
        <StatusBadge
          status="signed"
          label={t.contracts.statusFullySigned}
          size="sm"
        />
      );
    case "PENDING_SIGNATURES":
      return (
        <StatusBadge
          status="pending_signatures"
          label={t.contracts.statusPending}
          size="sm"
        />
      );
    case "DRAFT":
      return (
        <StatusBadge status="draft" label={t.contracts.statusDraft} size="sm" />
      );
    case "EXPIRED":
      return (
        <StatusBadge
          status="expired"
          label={t.contracts.statusExpired}
          size="sm"
        />
      );
    default:
      return <StatusBadge variant="neutral" label={norm} size="sm" />;
  }
}

function getStatusFilterLabel(status: string, t: Dictionary): string {
  switch (status) {
    case "ALL":
      return t.contracts.allContracts;
    case "PENDING_SIGNATURES":
      return t.contracts.statusPending;
    case "FULLY_SIGNED":
      return t.contracts.statusFullySigned;
    case "DRAFT":
      return t.contracts.statusDraft;
    case "EXPIRED":
      return t.contracts.statusExpired;
    default:
      return status;
  }
}

export const ContractsDashboard: React.FC = () => {
  const { t, locale } = useI18n();
  const [contracts, setContracts] = useState<ContractDetail[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [showBackupBanner, setShowBackupBanner] = useState(false);

  useEffect(() => {
    try {
      const lastBackup = localStorage.getItem(
        "intellicontracts_last_backup_at",
      );
      const dismissed = localStorage.getItem(
        "intellicontracts_backup_prompt_dismissed",
      );
      if (!lastBackup && !dismissed) {
        setShowBackupBanner(true);
      }
    } catch {
      return;
    }
  }, []);

  const handleDismissBackupBanner = () => {
    try {
      localStorage.setItem("intellicontracts_backup_prompt_dismissed", "true");
    } catch {
      return;
    }
    setShowBackupBanner(false);
  };

  const fetchContracts = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listContracts();
      setContracts(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch contracts.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchContracts();
  }, []);

  const filteredContracts = useMemo(() => {
    return contracts.filter((c) => {
      const status = extractString(c.status).toUpperCase();
      const matchesFilter = statusFilter === "ALL" || status === statusFilter;
      const title = (c.title || "").toLowerCase();
      const id = extractString(c.id).toLowerCase();
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query || title.includes(query) || id.includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [contracts, statusFilter, searchQuery]);

  const metrics = useMemo(() => {
    const total = contracts.length;
    const pending = contracts.filter(
      (c) => extractString(c.status).toUpperCase() === "PENDING_SIGNATURES",
    ).length;
    const signed = contracts.filter(
      (c) => extractString(c.status).toUpperCase() === "FULLY_SIGNED",
    ).length;
    const totalValueUsd = contracts.reduce((sum, c) => {
      const msSum = (c.milestones || []).reduce(
        (ms, m) => ms + (m.amountCents || 0),
        0,
      );
      return sum + msSum / 100;
    }, 0);

    return { total, pending, signed, totalValueUsd };
  }, [contracts]);

  const renderContractsContent = () => {
    if (isLoading) {
      return (
        <div className="space-y-4">
          <SkeletonTable rows={4} />
        </div>
      );
    }

    if (error) {
      return (
        <div className="bg-surface-elevated border border-border border-l-2 border-l-danger rounded-2xl p-6 text-center space-y-3">
          <p className="text-xs font-semibold text-ink">{error}</p>
          <button
            type="button"
            onClick={fetchContracts}
            className="px-4 py-2 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {t.common.retry}
          </button>
        </div>
      );
    }

    if (filteredContracts.length === 0) {
      return (
        <div className="bg-surface rounded-2xl border border-border p-8 sm:p-12 text-center space-y-6">
          <div className="w-14 h-14 bg-surface-elevated border border-border text-ink-muted rounded-xl flex items-center justify-center mx-auto">
            <FileText className="w-7 h-7 text-ink-muted" />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h3 className="text-lg font-bold text-ink">
              {t.contracts.emptyTitle}
            </h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              {searchQuery || statusFilter !== "ALL"
                ? t.contracts.filterEmptyDesc
                : t.contracts.emptyDesc}
            </p>
          </div>

          {!searchQuery && statusFilter === "ALL" && (
            <div className="grid sm:grid-cols-3 gap-4 max-w-2xl mx-auto text-left py-2">
              <div className="p-4 rounded-xl bg-canvas-subtle border border-border space-y-1">
                <span className="text-xs font-semibold text-ink block">
                  {t.contracts.step1Title}
                </span>
                <p className="text-[11px] text-ink-muted">
                  {t.contracts.step1Desc}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-canvas-subtle border border-border space-y-1">
                <span className="text-xs font-semibold text-ink block">
                  {t.contracts.step2Title}
                </span>
                <p className="text-[11px] text-ink-muted">
                  {t.contracts.step2Desc}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-canvas-subtle border border-border space-y-1">
                <span className="text-xs font-semibold text-ink block">
                  {t.contracts.step3Title}
                </span>
                <p className="text-[11px] text-ink-muted">
                  {t.contracts.step3Desc}
                </p>
              </div>
            </div>
          )}

          <div>
            <Link
              href="/contracts/new"
              className="inline-block px-6 py-3 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {t.contracts.createNew}
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="grid gap-4">
        {filteredContracts.map((contract) => {
          const contractId = extractString(contract.id);
          const statusStr = extractString(contract.status);
          const hashStr = extractString(contract.canonicalHashSha256);
          const totalCents = (contract.milestones || []).reduce(
            (sum, m) => sum + (m.amountCents || 0),
            0,
          );
          const currency = contract.milestones?.[0]?.currency || "USD";
          const acceptedMilestones =
            contract.milestones?.filter((m) => m.isAccepted).length || 0;
          const totalMilestones = contract.milestones?.length || 0;
          const isPending = statusStr.toUpperCase() === "PENDING_SIGNATURES";

          return (
            <div
              key={contractId}
              className="bg-surface rounded-2xl border border-border p-6 sm:p-7 space-y-5 shadow-xs hover:border-ink-muted/30 transition-colors"
            >
              {isPending && (
                <div className="p-3 bg-surface-elevated border border-border border-l-2 border-l-warning rounded-lg text-xs text-ink-muted">
                  {t.contracts.awaitingSignature}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-ink">
                      {contract.title}
                    </h3>
                    {getStatusBadge(statusStr, t)}
                  </div>
                  <p className="text-xs text-ink-muted font-medium">
                    ID: {contractId}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <span className="text-xs text-ink-muted block">
                    {t.drafting.totalValuation}
                  </span>
                  <span className="text-lg font-bold text-ink">
                    ${(totalCents / 100).toLocaleString()} {currency}
                  </span>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="font-semibold text-ink-muted block uppercase tracking-wider text-[10px]">
                    {t.contracts.parties}
                  </span>
                  <span className="text-ink font-medium block mt-1">
                    {contract.parties?.[0]?.email} ({t.contracts.issuerRole})
                  </span>
                  <span className="text-ink-muted block">
                    {contract.parties?.[1]?.email
                      ? `${contract.parties[1].email} (${t.contracts.recipientRole})`
                      : t.contracts.recipientPending}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-ink-muted block uppercase tracking-wider text-[10px]">
                    {t.contracts.deliverables}
                  </span>
                  <span className="text-ink font-medium block mt-1">
                    {totalMilestones} {t.contracts.milestonesDefined}
                  </span>
                  <span className="text-ink-muted block">
                    {acceptedMilestones} {t.contracts.milestonesReleasedCount}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-ink-muted block uppercase tracking-wider text-[10px]">
                    {t.verify.sha256Fingerprint}
                  </span>
                  <span
                    className="text-ink font-medium text-[11px] block mt-1 truncate"
                    title={hashStr}
                  >
                    {hashStr ? `${hashStr.substring(0, 20)}...` : "Pending"}
                  </span>
                  <span className="text-ink-faint text-[10px] block">
                    {t.contracts.statusFullySigned}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border-subtle">
                <div className="text-[11px] text-ink-muted">
                  {t.contracts.createdOn}:{" "}
                  {contract.createdAtUtc
                    ? new Date(contract.createdAtUtc).toLocaleDateString()
                    : "N/A"}
                </div>

                <div className="flex items-center gap-2">
                  {statusStr.toUpperCase() === "PENDING_SIGNATURES" && (
                    <Link
                      href={`/sign/${contractId}`}
                      className="px-3 py-1.5 bg-surface-elevated hover:bg-surface-hover text-ink border border-border text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      {t.contracts.signNow}
                    </Link>
                  )}
                  {hashStr && (
                    <Link
                      href={`/verify/${hashStr}`}
                      className="px-3 py-1.5 bg-surface-elevated hover:bg-surface-hover text-ink-muted hover:text-ink border border-border text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      {t.nav.verify}
                    </Link>
                  )}
                  <Link
                    href={`/contracts/${contractId}`}
                    className="px-4 py-1.5 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>{t.contracts.viewDetails}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <main className="min-h-screen bg-canvas text-ink py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2">
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-[0.14em] text-ink-muted font-medium">
              {t.hero.badge}
            </p>
            <h1 className="text-3xl font-bold text-ink tracking-tight">
              {t.contracts.vaultTitle}
            </h1>
            <p className="text-sm text-ink-muted">
              {t.contracts.vaultSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/settings/keys"
              className="px-4 py-2.5 bg-surface border border-border hover:bg-surface-hover text-ink-muted hover:text-ink text-xs font-semibold rounded-lg transition-colors"
            >
              {t.contracts.keyVault}
            </Link>
            <Link
              href="/verify"
              className="px-4 py-2.5 bg-surface border border-border hover:bg-surface-hover text-ink-muted hover:text-ink text-xs font-semibold rounded-lg transition-colors"
            >
              {t.nav.verify}
            </Link>
            <Link
              href="/contracts/new"
              className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold rounded-lg transition-colors flex items-center gap-2"
            >
              <span>{t.contracts.draftContract}</span>
            </Link>
          </div>
        </div>

        {showBackupBanner && (
          <div className="p-4 rounded-xl bg-surface-elevated border border-border border-l-2 border-l-warning text-xs text-ink flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <KeyRound className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <span className="font-semibold text-ink block">
                  {locale === "es"
                    ? "Respaldo Criptográfico Recomendado"
                    : "Cryptographic Backup Recommended"}
                </span>
                <span className="text-[11px] text-ink-muted">
                  {locale === "es"
                    ? "Tus claves de firma residen únicamente en este navegador. Exportá una copia de seguridad cifrada para no perder tu identidad."
                    : "Your signing keys reside only in this browser. Export an encrypted backup to prevent identity loss."}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/settings/keys"
                className="px-3.5 py-1.5 bg-surface hover:bg-surface-hover text-ink border border-border font-semibold rounded-lg transition-colors"
              >
                {t.keys.exportBackupBtn}
              </Link>
              <button
                type="button"
                onClick={handleDismissBackupBanner}
                className="p-1.5 text-ink-muted hover:text-ink transition-colors cursor-pointer"
                title={locale === "es" ? "Descartar" : "Dismiss"}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface p-5 rounded-xl border border-border">
            <span className="text-xs font-medium text-ink-muted block">
              {t.contracts.totalAgreements}
            </span>
            <span className="text-2xl font-bold text-ink mt-1 block">
              {metrics.total}
            </span>
            <span className="text-[11px] text-ink-faint mt-1 block">
              {t.contracts.totalAgreementsDesc}
            </span>
          </div>

          <div className="bg-surface p-5 rounded-xl border border-border">
            <span className="text-xs font-medium text-ink-muted flex items-center gap-1.5">
              <span
                className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"
                aria-hidden="true"
              />
              {t.contracts.awaitingSignature}
            </span>
            <span className="text-2xl font-bold text-ink mt-1 block tabular-nums">
              {metrics.pending}
            </span>
            <span className="text-[11px] text-ink-faint mt-1 block">
              {t.contracts.awaitingSignatureDesc}
            </span>
          </div>

          <div className="bg-surface p-5 rounded-xl border border-border">
            <span className="text-xs font-medium text-ink-muted flex items-center gap-1.5">
              <span
                className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                aria-hidden="true"
              />
              {t.contracts.fullyExecuted}
            </span>
            <span className="text-2xl font-bold text-ink mt-1 block tabular-nums">
              {metrics.signed}
            </span>
            <span className="text-[11px] text-ink-faint mt-1 block">
              {t.contracts.fullyExecutedDesc}
            </span>
          </div>

          <div className="bg-surface p-5 rounded-xl border border-border">
            <span className="text-xs font-medium text-ink block">
              {t.contracts.contractedValue}
            </span>
            <span className="text-2xl font-bold text-ink mt-1 block">
              $
              {metrics.totalValueUsd.toLocaleString(
                locale === "es" ? "es-ES" : "en-US",
              )}
            </span>
            <span className="text-[11px] text-ink-faint mt-1 block">
              {t.contracts.contractedValueDesc}
            </span>
          </div>
        </div>

        <div className="bg-surface p-3.5 rounded-xl border border-border flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto">
            {[
              "ALL",
              "PENDING_SIGNATURES",
              "FULLY_SIGNED",
              "DRAFT",
              "EXPIRED",
            ].map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-primary text-primary-ink"
                      : "text-ink-muted hover:text-ink hover:bg-surface-elevated"
                  }`}
                >
                  {getStatusFilterLabel(status, t)}
                </button>
              );
            })}
          </div>

          <div className="w-full md:w-72">
            <input
              type="text"
              placeholder={t.contracts.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs bg-canvas-subtle border border-border rounded-lg px-3 py-2 text-ink placeholder-ink-faint focus:outline-none focus:ring-2 focus:ring-trust/30 focus:border-border-focus"
            />
          </div>
        </div>

        {renderContractsContent()}
      </div>
    </main>
  );
};
