"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import {
  FileCheck2,
  Lock,
  Search,
  UploadCloud,
  FileText,
  Copy,
  Check,
  FileSearch,
  RotateCcw,
  ClipboardPaste,
  Eye,
} from "lucide-react";
import { PinModal } from "../../signing/components/PinModal";
import { ContractPdfViewerModal } from "../../contracts/components/ContractPdfViewerModal";
import {
  getPublicContract,
  unlockPublicContract,
} from "../../contracts/services/contract-api";
import {
  mapPublicVerificationToData,
  mapUnmaskedContractToData,
} from "../domain/verification-mapper";
import {
  SkeletonCard,
  LoadingSpinner,
} from "@/shared/components/LoadingSkeleton";
import { useI18n } from "@/shared/i18n/i18n-context";
import { ClientErrorAlert } from "@/shared/components/ClientErrorAlert";
import { ApiError } from "@/shared/api/api-client";
import { resolveClientError } from "@/shared/i18n/error-resolver";
import { getCategoryLabel } from "../../contracts/templates/it-templates";
import type { Dictionary } from "@/shared/i18n/types";

function formatRoleLabel(role: string, locale: string): string {
  const norm = role.toUpperCase();
  if (norm.includes("ISSUER") || norm.includes("FREELANCER")) {
    return locale === "es" ? "Prestador / Emisor" : "Service Provider / Issuer";
  }
  if (norm.includes("RECIPIENT") || norm.includes("CLIENT")) {
    return locale === "es" ? "Cliente Contratante" : "Contracting Client";
  }
  if (norm.includes("ARBITRATOR")) {
    return locale === "es"
      ? "Árbitro Criptográfico"
      : "Cryptographic Arbitrator";
  }
  if (norm.includes("AUDITOR")) {
    return locale === "es" ? "Auditor Técnico" : "Technical Auditor";
  }
  return role
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatStatusLabel(status: string, t: Dictionary): string {
  const norm = status.toUpperCase();
  switch (norm) {
    case "DRAFT":
      return t.contracts.statusDraft;
    case "PENDING_SIGNATURES":
    case "PENDING":
      return t.contracts.statusPending;
    case "FULLY_SIGNED":
      return t.contracts.statusFullySigned;
    case "VOIDED":
      return t.contracts.statusVoided;
    case "EXPIRED":
      return t.contracts.statusExpired;
    default:
      return status
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase());
  }
}

function formatVerificationStatus(
  verificationStatus: string,
  contractStatus: string,
  locale: string,
): string {
  const isFullySigned = contractStatus.toUpperCase() === "FULLY_SIGNED";
  if (
    isFullySigned ||
    verificationStatus.includes("CERTIFIED") ||
    verificationStatus.includes("FULLY_SIGNED")
  ) {
    return locale === "es"
      ? "Certificado Criptográficamente"
      : "Cryptographically Certified";
  }
  if (
    verificationStatus.includes("PENDING") ||
    contractStatus.toUpperCase().includes("PENDING") ||
    contractStatus.toUpperCase() === "DRAFT"
  ) {
    return locale === "es" ? "Pendiente de Firmas" : "Pending Signatures";
  }
  return locale === "es" ? "Verificado y Activo" : "Verified & Active";
}

function formatTaxId(taxId: string, locale: string): string {
  if (taxId.includes("MASKED") || taxId.includes("***")) {
    return locale === "es" ? "Confidencial" : "Confidential";
  }
  if (taxId.toUpperCase() === "VERIFIED") {
    return locale === "es" ? "Verificado" : "Verified";
  }
  return taxId.replaceAll("_", " ");
}

function formatPartyLegalName(
  legalName: string,
  role: string,
  t: Dictionary,
): string {
  const lower = legalName.toLowerCase();
  if (lower.includes("masked") || lower.includes("enmascarado")) {
    const norm = role.toUpperCase();
    if (norm.includes("ISSUER") || norm.includes("FREELANCER")) {
      return t.verify.maskedFreelancer;
    }
    if (norm.includes("RECIPIENT") || norm.includes("CLIENT")) {
      return t.verify.maskedClient;
    }
    return t.verify.maskedParty;
  }
  return legalName;
}

export interface PublicParty {
  readonly role: string;
  readonly legalName: string;
  readonly taxIdentifier: string;
  readonly email: string;
}

export interface PublicSignature {
  readonly partyId: string;
  readonly signatureAlgorithm: string;
  readonly signedAtUtc: string;
}

export interface PublicMilestone {
  readonly id: string;
  readonly title: string;
  readonly deliverables?: string;
  readonly amountCents?: number;
  readonly currency?: string;
}

export interface PublicContractData {
  readonly id?: string;
  readonly canonicalHashSha256: string;
  readonly title: string;
  readonly category: string;
  readonly status: string;
  readonly verificationStatus: string;
  readonly createdAtUtc: string;
  readonly expiresAtUtc: string;
  readonly fullySignedAtUtc?: string | null;
  readonly parties: readonly PublicParty[];
  readonly signatures: readonly PublicSignature[];
  readonly isUnmasked: boolean;
  readonly canonicalPayload?: Record<string, unknown>;
  readonly milestones?: readonly PublicMilestone[];
  readonly pdfDownloadUrl?: string | null;
}

interface VerificationPortalProps {
  readonly initialData?: PublicContractData | null;
  readonly hashQuery?: string;
}

const SAMPLE_DEMO_HASH =
  "59bb9238db7f8b43b14f73e837dec350c25a812e9f2da1ac8ea94f619180e32a";

export const VerificationPortal: React.FC<
  Readonly<VerificationPortalProps>
> = ({ initialData, hashQuery = "" }) => {
  const { t, locale } = useI18n();
  const [contract, setContract] = useState<PublicContractData | null>(
    initialData ?? null,
  );
  const [searchHash, setSearchHash] = useState(hashQuery);
  const [activeTab, setActiveTab] = useState<"hash" | "file">("hash");
  const [detailTab, setDetailTab] = useState<
    "parties" | "milestones" | "payload"
  >("parties");
  const [isLoading, setIsLoading] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [formError, setFormError] = useState<unknown>(null);
  const [copiedHash, setCopiedHash] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [computedFileHash, setComputedFileHash] = useState<string | null>(null);
  const [isHashingFile, setIsHashingFile] = useState(false);
  const [isDragActive, setIsDragActive] = useState(false);
  const [shouldScrollToResult, setShouldScrollToResult] = useState(false);
  const resultSectionRef = useRef<HTMLDivElement>(null);

  const executeVerification = useCallback(
    async (queryInput: string) => {
      const query = queryInput.trim();
      if (!query) return;

      if (query.length < 8) {
        setContract(null);
        setFormError(t.clientErrors.invalidHashLengthMsg);
        return;
      }

      setIsLoading(true);
      setFormError(null);

      try {
        const response = await getPublicContract(query);
        const data = mapPublicVerificationToData(response, query);
        setContract(data);
      } catch (err) {
        setContract(null);
        setFormError(err);
      } finally {
        setIsLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    if (hashQuery && hashQuery.trim().length >= 8 && !contract) {
      executeVerification(hashQuery);
    }
  }, [hashQuery, contract, executeVerification]);

  const handleSearchSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    await executeVerification(searchHash);
  };

  const handlePasteClipboard = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text?.trim()) {
          setSearchHash(text.trim());
        }
      }
    } catch {
      return;
    }
  };

  useEffect(() => {
    if (shouldScrollToResult && contract && !isLoading) {
      setShouldScrollToResult(false);
      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      resultSectionRef.current?.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "start",
      });
    }
  }, [shouldScrollToResult, contract, isLoading]);

  const handleUseSampleHash = () => {
    setActiveTab("hash");
    setFormError(null);
    setComputedFileHash(null);
    setSearchHash(SAMPLE_DEMO_HASH);
    setShouldScrollToResult(true);
    void executeVerification(SAMPLE_DEMO_HASH);
  };

  const computeFileSha256 = async (file: File) => {
    setIsHashingFile(true);
    setFormError(null);
    try {
      const buffer = await file.arrayBuffer();
      const digestBuffer = await crypto.subtle.digest("SHA-256", buffer);
      const hashArray = Array.from(new Uint8Array(digestBuffer));
      const hashHex = hashArray
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      setComputedFileHash(hashHex);
      setSearchHash(hashHex);
      await executeVerification(hashHex);
    } catch (err) {
      setFormError(err);
    } finally {
      setIsHashingFile(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      computeFileSha256(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      computeFileSha256(file);
    }
  };

  const handleCopyHash = () => {
    if (!contract?.canonicalHashSha256) return;
    navigator.clipboard.writeText(contract.canonicalHashSha256);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  const handleCopyId = () => {
    if (!contract?.id) return;
    navigator.clipboard.writeText(contract.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleUnlockPin = async (pin: string) => {
    if (!contract) return;
    setIsUnlocking(true);
    setFormError(null);

    try {
      const rawPayloadId = contract.canonicalPayload?.id;
      let contractId = contract.canonicalHashSha256;
      if (typeof rawPayloadId === "string") {
        contractId = rawPayloadId;
      } else if (typeof rawPayloadId === "number") {
        contractId = String(rawPayloadId);
      }
      const unmasked = await unlockPublicContract(contractId, pin);
      const data = mapUnmaskedContractToData(
        unmasked,
        contract.canonicalHashSha256,
      );
      setContract(data);
      setIsPinModalOpen(false);
    } catch (err) {
      setFormError(err);
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleResetSearch = () => {
    setContract(null);
    setSearchHash("");
    setComputedFileHash(null);
    setFormError(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-4 sm:py-6 text-ink animate-fade-in-up">
      <div className="flex items-center gap-2 text-xs text-ink-muted mb-6 font-medium">
        <Link href="/" className="hover:text-ink transition-colors">
          {locale === "es" ? "Inicio" : "Home"}
        </Link>
        <span className="text-ink-faint">/</span>
        <span className="text-ink">{t.nav.verify}</span>
      </div>

      <div className="mb-8 text-center max-w-2xl mx-auto space-y-2.5">
        <p className="text-[11px] uppercase tracking-[0.16em] text-ink-muted font-medium">
          {t.verify.portalBadge}
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold text-ink tracking-tight">
          {t.verify.portalTitle}
        </h1>
        <p className="text-sm text-ink-muted leading-relaxed">
          {t.verify.portalDesc}
        </p>
      </div>

      <div className="bg-surface border border-border rounded-2xl p-6 sm:p-8 shadow-md mb-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4 mb-6">
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-surface-elevated border border-border">
            <button
              type="button"
              onClick={() => setActiveTab("hash")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                activeTab === "hash"
                  ? "bg-primary text-primary-ink shadow-xs"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>{t.verify.tabDirectHash}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("file")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                activeTab === "file"
                  ? "bg-primary text-primary-ink shadow-xs"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>{t.verify.tabFileVerify}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {process.env.NODE_ENV !== "production" && (
              <button
                type="button"
                onClick={handleUseSampleHash}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-surface-hover text-ink-muted hover:text-ink border border-border text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
              >
                <FileSearch className="w-3.5 h-3.5 text-ink-muted" />
                <span>{t.verify.sampleHashBtn}</span>
              </button>
            )}

            {contract && (
              <button
                type="button"
                onClick={handleResetSearch}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-surface-hover text-ink-muted hover:text-ink border border-border text-xs font-semibold transition-colors cursor-pointer"
                title={t.verify.clearSearch}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.verify.clearSearch}</span>
              </button>
            )}
          </div>
        </div>

        {activeTab === "hash" ? (
          <form onSubmit={handleSearchSubmit} className="space-y-4">
            <div className="p-4 rounded-xl bg-surface-elevated/60 border border-border text-xs text-ink-muted flex items-start gap-3">
              <FileCheck2 className="w-4 h-4 text-ink-muted shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-ink">
                  {locale === "es"
                    ? "Comprobación por Código de Verificación o Huella Digital"
                    : "Verification by Verification Code or Digital Fingerprint"}
                </p>
                <p className="text-[11px] leading-relaxed text-ink-muted">
                  {t.verify.manualCodeHint}
                </p>
              </div>
            </div>

            <div className="relative flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1">
                <label htmlFor="hash-search-input" className="sr-only">
                  {t.verify.tabDirectHash}
                </label>
                <input
                  id="hash-search-input"
                  type="text"
                  required
                  value={searchHash}
                  onChange={(e) => setSearchHash(e.target.value)}
                  placeholder={t.verify.hashPlaceholder}
                  className="w-full text-xs sm:text-sm pl-4 pr-24 py-3 bg-surface-elevated border border-border text-ink placeholder-ink-faint rounded-xl focus:border-border-focus focus:ring-1 focus:ring-trust focus:outline-none font-mono transition-colors"
                />
                <button
                  type="button"
                  onClick={handlePasteClipboard}
                  title={t.clientErrors.pasteFromClipboard}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface hover:bg-surface-hover text-ink-muted hover:text-ink text-[11px] font-semibold border border-border transition-colors cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {locale === "es" ? "Pegar" : "Paste"}
                  </span>
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading || !searchHash.trim()}
                className={`px-6 py-3 font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 text-xs sm:text-sm shrink-0 ${
                  !searchHash.trim() || isLoading
                    ? "bg-surface-elevated text-ink-faint border border-border cursor-not-allowed opacity-60"
                    : "bg-primary hover:bg-primary-hover text-primary-ink shadow-xs cursor-pointer"
                }`}
              >
                {isLoading ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span>{t.verify.verifying}</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>{t.verify.verifyBtn}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragActive(true);
              }}
              onDragLeave={() => setIsDragActive(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${
                isDragActive
                  ? "border-primary bg-surface-elevated shadow-inner"
                  : "border-border hover:border-ink-faint bg-surface-elevated/40"
              }`}
            >
              <input
                id="file-verify-input"
                type="file"
                accept=".pdf,.json,application/pdf,application/json"
                onChange={handleFileInputChange}
                className="sr-only"
              />
              <label
                htmlFor="file-verify-input"
                className="flex flex-col items-center justify-center gap-3 cursor-pointer"
              >
                <div className="w-12 h-12 rounded-2xl bg-surface border border-border flex items-center justify-center text-ink-muted shadow-inner">
                  {isHashingFile ? (
                    <LoadingSpinner size="md" />
                  ) : (
                    <UploadCloud className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-ink">
                    {t.verify.dropzoneTitle}
                  </h3>
                  <p className="text-xs text-ink-muted mt-1 max-w-md mx-auto leading-relaxed">
                    {t.verify.dropzoneDesc}
                  </p>
                </div>
                <span className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-elevated hover:bg-surface-hover text-ink text-xs font-semibold border border-border transition-colors">
                  <FileText className="w-4 h-4 text-ink-muted" />
                  <span>{t.verify.dropzoneAction}</span>
                </span>
              </label>
            </div>

            {computedFileHash && (
              <div className="p-3.5 rounded-xl bg-surface-elevated border border-border text-xs flex flex-wrap items-center justify-between gap-2">
                <span className="text-ink-muted font-semibold">
                  {t.verify.computedHashLabel}
                </span>
                <span className="font-mono text-ink break-all text-[11px]">
                  {computedFileHash}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="mt-6">
          <ClientErrorAlert
            error={formError}
            onDismiss={() => setFormError(null)}
          />
        </div>
      </div>

      {isLoading && <SkeletonCard />}

      {contract && !isLoading && (
        <div
          ref={resultSectionRef}
          className="scroll-mt-20 bg-surface border border-border rounded-2xl p-6 sm:p-8 shadow-soft space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-ink-muted font-medium">
                <span className="uppercase tracking-wider text-[11px]">
                  {getCategoryLabel(contract.category, locale as "es" | "en")}
                </span>
                <span className="text-ink-faint">·</span>
                <span>{formatStatusLabel(contract.status, t)}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
                {contract.title}
              </h2>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium bg-surface-elevated text-ink border border-border">
              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                {formatVerificationStatus(
                  contract.verificationStatus,
                  contract.status,
                  locale,
                )}
              </span>
            </div>
          </div>

          {contract.id && (
            <div className="p-4 rounded-xl bg-surface-elevated border border-border flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <span className="text-[10px] font-bold text-ink-muted uppercase tracking-wider block">
                  {t.verify.verificationIdLabel}
                </span>
                <span className="font-mono text-xs sm:text-sm text-ink font-semibold break-all select-all block">
                  {contract.id}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyId}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface hover:bg-surface-hover text-ink text-xs font-semibold border border-border transition-colors cursor-pointer shrink-0"
                title={t.common.copy}
              >
                {copiedId ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-ink font-semibold">
                      {t.common.copied}
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-ink-muted" />
                    <span>{t.common.copy}</span>
                  </>
                )}
              </button>
            </div>
          )}

          <div className="p-4 rounded-xl bg-surface-elevated border border-border flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <span className="text-[10px] font-bold text-ink-muted uppercase tracking-wider block">
                {t.verify.sha256Fingerprint}
              </span>
              <span className="font-mono text-xs sm:text-sm text-ink break-all select-all block">
                {contract.canonicalHashSha256}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyHash}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface hover:bg-surface-hover text-ink text-xs font-semibold border border-border transition-colors cursor-pointer shrink-0"
              title={t.clientErrors.copyHash}
            >
              {copiedHash ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-ink font-semibold">
                    {t.common.copied}
                  </span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-ink-muted" />
                  <span>{t.common.copy}</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-surface-elevated border border-border">
              <span className="text-[10px] uppercase font-bold text-ink-faint block mb-0.5">
                {t.verify.timelineCreated}
              </span>
              <span className="text-ink font-semibold font-mono">
                {new Date(contract.createdAtUtc).toLocaleString()}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-surface-elevated border border-border">
              <span className="text-[10px] uppercase font-bold text-ink-faint block mb-0.5">
                {t.verify.timelineSigned}
              </span>
              <span className="text-ink font-semibold font-mono">
                {contract.fullySignedAtUtc
                  ? new Date(contract.fullySignedAtUtc).toLocaleString()
                  : "—"}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-surface-elevated border border-border">
              <span className="text-[10px] uppercase font-bold text-ink-faint block mb-0.5">
                {t.verify.timelineExpires}
              </span>
              <span className="text-ink font-semibold font-mono">
                {new Date(contract.expiresAtUtc).toLocaleDateString()}
              </span>
            </div>
          </div>

          <div className="border-t border-border pt-6">
            {contract.isUnmasked && (
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-surface-elevated border border-border mb-4 w-fit">
                <button
                  type="button"
                  onClick={() => setDetailTab("parties")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    detailTab === "parties"
                      ? "bg-surface text-ink border border-border shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {t.verify.tabParties}
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTab("milestones")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    detailTab === "milestones"
                      ? "bg-surface text-ink border border-border shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {t.verify.tabMilestones}
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTab("payload")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    detailTab === "payload"
                      ? "bg-surface text-ink border border-border shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {t.verify.tabPayload}
                </button>
              </div>
            )}

            {detailTab === "parties" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {contract.parties.map((party) => (
                  <div
                    key={`${party.role}-${party.legalName}-${party.email}`}
                    className="bg-surface-elevated border border-border p-5 rounded-xl space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                        {formatRoleLabel(party.role, locale)}
                      </span>
                      <span className="text-[10px] text-ink-faint font-mono">
                        {formatTaxId(party.taxIdentifier, locale)}
                      </span>
                    </div>
                    <div className="font-bold text-ink text-sm">
                      {formatPartyLegalName(party.legalName, party.role, t)}
                    </div>
                    <div className="text-xs text-ink-muted font-mono">
                      {party.email}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {detailTab === "milestones" && (
              <div className="space-y-3">
                {contract.milestones && contract.milestones.length > 0 ? (
                  contract.milestones.map((m, idx) => (
                    <div
                      key={m.id || `m-${idx}`}
                      className="p-4 rounded-xl bg-surface-elevated border border-border flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <span className="font-bold text-ink block">
                          {m.title}
                        </span>
                        {m.deliverables && (
                          <span className="text-ink-muted block text-[11px]">
                            {m.deliverables}
                          </span>
                        )}
                      </div>
                      {m.amountCents !== undefined && (
                        <div className="text-right">
                          <span className="font-mono font-semibold text-ink text-sm block tabular-nums">
                            {(m.amountCents / 100).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}{" "}
                            {m.currency ?? "USD"}
                          </span>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-ink-muted italic p-4 text-center">
                    {t.verify.noMilestones}
                  </p>
                )}
              </div>
            )}

            {detailTab === "payload" && (
              <div className="space-y-3">
                {contract.canonicalPayload ? (
                  <div className="bg-canvas border border-border p-4 rounded-xl overflow-x-auto">
                    <pre className="text-xs font-mono text-ink-muted leading-relaxed whitespace-pre-wrap">
                      {JSON.stringify(contract.canonicalPayload, null, 2)}
                    </pre>
                  </div>
                ) : (
                  <p className="text-xs text-ink-muted italic p-4 text-center">
                    {t.verify.maskedNoticeDesc}
                  </p>
                )}
              </div>
            )}
          </div>

          {!contract.isUnmasked ? (
            <div className="border border-dashed border-border bg-surface-elevated/60 p-6 sm:p-8 rounded-2xl text-center space-y-3 mt-6">
              <div className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center text-ink-muted mx-auto">
                <Lock className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-ink">
                {t.verify.maskedNoticeTitle}
              </h4>
              <p className="text-xs text-ink-muted max-w-xl mx-auto leading-relaxed">
                {t.verify.maskedNoticeDesc}
              </p>
              <button
                type="button"
                onClick={() => setIsPinModalOpen(true)}
                className="mt-3 px-6 py-2.5 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                {t.verify.unmaskBtn}
              </button>
            </div>
          ) : (
            <div className="border-t border-border pt-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-bold text-ink flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{t.verify.verifiedTitle}</span>
                </h4>
                <p className="text-xs text-ink-muted mt-0.5">
                  {t.verify.sha256Fingerprint}:{" "}
                  {contract.canonicalHashSha256.slice(0, 16)}...
                </p>
              </div>

              {contract.pdfDownloadUrl && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPdfModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-surface hover:bg-surface-hover text-ink text-xs font-semibold rounded-xl border border-border shadow-xs transition-colors cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    <span>{t.contractViewer.pdfViewer.title}</span>
                  </button>

                  <a
                    href={contract.pdfDownloadUrl}
                    download
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    <FileCheck2 className="w-4 h-4" />
                    <span>{t.verify.downloadPdfBtn}</span>
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {contract?.pdfDownloadUrl && (
        <ContractPdfViewerModal
          isOpen={isPdfModalOpen}
          onClose={() => setIsPdfModalOpen(false)}
          pdfUrl={contract.pdfDownloadUrl}
          documentTitle={contract.title}
          hash={contract.canonicalHashSha256}
          contractNumber={contract.id}
        />
      )}

      <PinModal
        isOpen={isPinModalOpen}
        onSubmitPin={handleUnlockPin}
        onClose={() => {
          setIsPinModalOpen(false);
          setFormError(null);
        }}
        onLockoutExpired={() => setFormError(null)}
        isSubmitting={isUnlocking}
        errorMessage={
          formError ? resolveClientError(formError, t).message : undefined
        }
        retryAfterSeconds={
          formError instanceof ApiError
            ? formError.retryAfterSeconds
            : undefined
        }
      />
    </div>
  );
};
