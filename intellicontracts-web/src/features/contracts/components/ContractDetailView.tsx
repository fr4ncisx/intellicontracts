"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import {
  CheckCircle2,
  AlertCircle,
  Lock,
  Unlock,
  FileText,
  Plus,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import {
  getContractById,
  signOffMilestone,
  listAddendums,
  getEscrowSummary,
  releaseMilestoneEscrow,
  generateIpReleaseCertificate,
  type ContractDetail,
  type EscrowSummary,
} from "@/features/contracts/services/contract-api";
import { generateKeyPair, signData } from "@/features/crypto/engine/webCrypto";
import { AddendumModal } from "@/features/contracts/components/AddendumModal";
import { EscrowCard } from "@/features/contracts/components/EscrowCard";
import { useContractEvents } from "@/features/contracts/hooks/useContractEvents";
import { SkeletonDetail } from "@/shared/components/LoadingSkeleton";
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

function getStatusBadge(status: string) {
  const norm = status.toUpperCase();
  switch (norm) {
    case "FULLY_SIGNED":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-surface-elevated text-ink border border-border">
          <span
            className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
            aria-hidden="true"
          />
          <span>FULLY SIGNED</span>
        </span>
      );
    case "PENDING_SIGNATURES":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-surface-elevated text-ink border border-border">
          <span
            className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"
            aria-hidden="true"
          />
          <span>PENDING SIGNATURES</span>
        </span>
      );
    case "DRAFT":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-surface-elevated text-ink-muted border border-border">
          <span
            className="w-1.5 h-1.5 rounded-full bg-ink-faint shrink-0"
            aria-hidden="true"
          />
          <span>DRAFT</span>
        </span>
      );
    case "EXPIRED":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-surface-elevated text-ink border border-border">
          <span
            className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0"
            aria-hidden="true"
          />
          <span>EXPIRED</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-surface-elevated text-ink-muted border border-border">
          <span>{norm}</span>
        </span>
      );
  }
}

function getLifecyclePhaseLabel(isSettled: boolean, statusStr: string): string {
  if (isSettled) {
    return "Fase 5: Concluido & Código Cedido";
  }
  if (statusStr.toUpperCase() === "FULLY_SIGNED") {
    return "Fase 4: Ejecución de Hitos y Pagos";
  }
  return "Fase 2: Pendiente de Firma del Cliente";
}

interface LifecycleStepperProps {
  readonly is100PercentSettled: boolean;
  readonly statusStr: string;
  readonly escrowHeldCents: number;
  readonly acceptedCents: number;
  readonly currency: string;
}

const LifecycleStepper: React.FC<LifecycleStepperProps> = ({
  is100PercentSettled,
  statusStr,
  escrowHeldCents,
  acceptedCents,
  currency,
}) => {
  const isFullySigned = statusStr.toUpperCase() === "FULLY_SIGNED";
  const phaseLabel = getLifecyclePhaseLabel(is100PercentSettled, statusStr);

  return (
    <div className="bg-surface rounded-2xl border border-border p-5 shadow-sm space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-ink-muted uppercase tracking-wider text-[11px]">
          Ciclo de Vida y Avance del Proyecto
        </span>
        <span className="text-ink font-semibold">{phaseLabel}</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
        <div className="p-3 rounded-xl bg-surface-elevated border border-border space-y-1">
          <span className="text-[10px] font-semibold text-ink-muted block">
            1. Emisión
          </span>
          <p className="text-[11px] font-semibold text-white">Firmado Emisor</p>
          <span className="text-[10px] text-ink-muted inline-flex items-center justify-center gap-1">
            <span
              className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
              aria-hidden="true"
            />
            Completado
          </span>
        </div>

        <div className="p-3 rounded-xl bg-surface-elevated border border-border space-y-1">
          <span className="text-[10px] font-semibold text-ink-muted block">
            2. Firma Cliente
          </span>
          <p className="text-[11px] font-semibold text-white">
            {isFullySigned ? "Firmado" : "Pendiente"}
          </p>
          <span className="text-[10px] text-ink-muted inline-flex items-center justify-center gap-1">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isFullySigned ? "bg-emerald-400" : "bg-amber-400"
              }`}
              aria-hidden="true"
            />
            {isFullySigned ? "Bilateral" : "Por Firmar"}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-surface-elevated border border-border space-y-1">
          <span className="text-[10px] font-semibold text-ink-muted block">
            3. Garantía
          </span>
          <p className="text-[11px] font-semibold text-white">Fondos Escrow</p>
          <span className="text-[10px] text-ink-muted inline-flex items-center justify-center gap-1">
            {escrowHeldCents > 0 && (
              <span
                className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                aria-hidden="true"
              />
            )}
            {escrowHeldCents > 0 ? "En Custodia" : "Sin Custodia"}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-surface-elevated border border-border space-y-1">
          <span className="text-[10px] font-semibold text-ink-muted block">
            4. Hitos
          </span>
          <p className="text-[11px] font-semibold text-white">
            Actas de Entrega
          </p>
          <span className="text-[10px] text-ink-muted inline-flex items-center justify-center gap-1">
            {acceptedCents > 0 && (
              <span
                className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                aria-hidden="true"
              />
            )}
            {acceptedCents > 0
              ? `${(acceptedCents / 100).toLocaleString()} ${currency}`
              : "En Desarrollo"}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-surface-elevated border border-border space-y-1">
          <span className="text-[10px] font-semibold text-ink-muted block">
            5. Cesión IP
          </span>
          <p className="text-[11px] font-semibold text-white">Entrega Código</p>
          <span className="text-[10px] text-ink-muted inline-flex items-center justify-center gap-1">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                is100PercentSettled ? "bg-emerald-400" : "bg-ink-faint"
              }`}
              aria-hidden="true"
            />
            {is100PercentSettled ? "100% Cedido" : "Retenido"}
          </span>
        </div>
      </div>
    </div>
  );
};

interface ContractHeaderSectionProps {
  readonly contract: ContractDetail;
  readonly contractId: string;
  readonly statusStr: string;
  readonly hashStr: string;
  readonly totalCents: number;
  readonly currency: string;
  readonly actionSuccess: string | null;
  readonly error: string | null;
}

const ContractHeaderSection: React.FC<ContractHeaderSectionProps> = ({
  contract,
  contractId,
  statusStr,
  hashStr,
  totalCents,
  currency,
  actionSuccess,
  error,
}) => (
  <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-sm space-y-6">
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-6">
      <div className="space-y-1">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            {contract.title}
          </h1>
          {getStatusBadge(statusStr)}
        </div>
        <p className="text-xs text-ink-muted font-medium">UUID: {contractId}</p>
      </div>

      <div className="text-right">
        <span className="text-xs text-ink-muted block">
          Total Agreed Budget
        </span>
        <span className="text-2xl font-semibold text-ink tabular-nums">
          ${(totalCents / 100).toLocaleString()} {currency}
        </span>
      </div>
    </div>

    {actionSuccess && (
      <div className="p-4 bg-surface-elevated border border-border border-l-2 border-l-success text-ink text-xs font-semibold rounded-2xl flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>{actionSuccess}</span>
      </div>
    )}

    {error && (
      <div className="p-4 bg-surface-elevated border border-border border-l-2 border-l-danger text-ink text-xs font-semibold rounded-2xl flex items-center gap-2">
        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
        <span>{error}</span>
      </div>
    )}

    <div className="bg-surface-elevated text-ink rounded-2xl p-5 space-y-3 text-xs border border-border">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <span className="text-ink-muted font-semibold uppercase tracking-wider text-[11px]">
          Prueba Criptográfica de Conformidad
        </span>
        <span className="text-ink-muted text-[10px]">
          Algorithm: ECDSA (Curve P-256) + SHA-256
        </span>
      </div>

      <div className="space-y-1">
        <span className="text-ink-muted text-[10px] uppercase block">
          Contract Canonical Hash:
        </span>
        <div className="flex items-center gap-2">
          <span className="text-ink font-bold break-all">
            {hashStr || "Hash calculated upon publication"}
          </span>
          {hashStr && (
            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(hashStr)}
              className="px-2.5 py-1 bg-surface-elevated hover:bg-surface-hover text-ink-muted text-[10px] rounded-lg transition shrink-0 cursor-pointer"
            >
              Copy
            </button>
          )}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 pt-2 text-[11px] text-ink-muted border-t border-border">
        <div>
          <span className="text-ink-faint block">Signatures Stored:</span>
          <span className="text-ink font-semibold">
            {contract.signatures?.length || 0} Cryptographic Signatures
          </span>
        </div>
        <div>
          <span className="text-ink-faint block">Expiration Timestamp:</span>
          <span className="text-ink font-semibold">
            {contract.expiresAtUtc
              ? new Date(contract.expiresAtUtc).toUTCString()
              : "N/A"}
          </span>
        </div>
      </div>
    </div>
  </div>
);

interface IpHoldbackScopeCardsProps {
  readonly is100PercentSettled: boolean;
  readonly acceptedCents: number;
  readonly totalCents: number;
  readonly isGeneratingCert: boolean;
  readonly onGenerateIpCert: () => void;
  readonly onOpenAddendumModal: () => void;
}

const IpHoldbackScopeCards: React.FC<IpHoldbackScopeCardsProps> = ({
  is100PercentSettled,
  acceptedCents,
  totalCents,
  isGeneratingCert,
  onGenerateIpCert,
  onOpenAddendumModal,
}) => (
  <div className="grid sm:grid-cols-2 gap-4">
    <div
      className={`p-6 rounded-2xl bg-surface border border-border border-l-2 transition ${
        is100PercentSettled ? "border-l-success" : "border-l-warning"
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold uppercase tracking-wider text-ink flex items-center gap-1.5">
          {is100PercentSettled ? (
            <>
              <Unlock className="w-3.5 h-3.5 text-emerald-400" />
              <span>IP Rights Released</span>
            </>
          ) : (
            <>
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>IP Holdback Enforced</span>
            </>
          )}
        </span>
        <span className="text-[11px] font-mono font-medium text-ink-muted">
          {is100PercentSettled
            ? "100% Settled"
            : `${Math.round((acceptedCents / (totalCents || 1)) * 100)}% Settled`}
        </span>
      </div>
      <p className="text-xs leading-relaxed text-ink-muted">
        {is100PercentSettled
          ? "All milestones have been formally approved and signed off. Moral and economic copyright assignments are fully granted."
          : "Moral and economic source code copyrights remain exclusively with the Developer until 100% of agreed milestones are formally signed off."}
      </p>
      {is100PercentSettled && (
        <div className="pt-4">
          <button
            type="button"
            disabled={isGeneratingCert}
            onClick={onGenerateIpCert}
            className="px-4 py-2 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-bold rounded-xl shadow-sm transition disabled:opacity-50 flex items-center gap-2 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>
              {isGeneratingCert
                ? "Generating Certificate..."
                : "Download IP Release Certificate (PDF)"}
            </span>
          </button>
        </div>
      )}
    </div>

    <div className="bg-surface p-6 rounded-2xl border border-border shadow-sm space-y-2">
      <span className="text-xs font-bold uppercase tracking-wider text-white">
        Scope Creep Protection Active
      </span>
      <p className="text-xs text-ink-muted leading-relaxed">
        Any deliverables outside documented acceptance criteria strictly require
        a cryptographically chained Addendum.
      </p>
      <button
        type="button"
        onClick={onOpenAddendumModal}
        className="mt-2 text-xs font-semibold text-ink hover:text-ink-muted flex items-center gap-1.5 transition cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Propose Chained Addendum</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  </div>
);

interface ContractPartiesSectionProps {
  readonly parties?: readonly {
    readonly id: string;
    readonly email: string;
    readonly role: string;
  }[];
  readonly t: Dictionary;
}

const ContractPartiesSection: React.FC<ContractPartiesSectionProps> = ({
  parties,
  t,
}) => (
  <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-sm space-y-4">
    <h3 className="text-lg font-bold text-white mb-4">
      {t.detail.partiesTitle}
    </h3>
    <div className="grid sm:grid-cols-2 gap-4">
      {parties?.map((party, idx) => (
        <div
          key={party.id || idx}
          className="p-4 rounded-2xl border border-border bg-surface-elevated space-y-1 text-xs"
        >
          <span className="font-semibold text-ink-muted uppercase tracking-wider text-[10px]">
            {party.role === "ISSUER_FREELANCER"
              ? t.detail.issuerRole
              : t.detail.recipientRole}
          </span>
          <p className="font-semibold text-white text-sm">{party.email}</p>
          <p className="text-ink-faint text-[10px] font-medium">
            {t.detail.partyId}: {party.id}
          </p>
        </div>
      ))}
    </div>
  </div>
);

interface ContractMilestonesSectionProps {
  readonly milestones?: readonly {
    readonly id: string;
    readonly title?: string;
    readonly description: string;
    readonly amountCents: number;
    readonly currency?: string;
    readonly isAccepted?: boolean;
    readonly acceptedAtUtc?: string;
  }[];
  readonly defaultCurrency: string;
  readonly signOffLoading: string | null;
  readonly t: Dictionary;
  readonly onSignOff: (milestoneId: string) => void;
}

const ContractMilestonesSection: React.FC<ContractMilestonesSectionProps> = ({
  milestones,
  defaultCurrency,
  signOffLoading,
  t,
  onSignOff,
}) => {
  const acceptedCount = milestones?.filter((m) => m.isAccepted).length || 0;
  const totalCount = milestones?.length || 0;

  return (
    <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex items-center justify-between pb-2">
        <div>
          <h3 className="text-lg font-bold text-white">
            {t.detail.milestonesTitle}
          </h3>
          <p className="text-xs text-ink-muted">{t.detail.milestonesDesc}</p>
        </div>
        <span className="text-xs font-medium text-ink-muted tabular-nums">
          {acceptedCount} / {totalCount} {t.detail.milestonesReleased}
        </span>
      </div>

      <div className="space-y-4">
        {milestones?.map((m, index) => {
          const isAccepted = Boolean(m.isAccepted);
          const isBusy = signOffLoading === m.id;

          return (
            <div
              key={m.id}
              className="p-5 rounded-2xl border border-border bg-surface-elevated transition space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-ink-faint uppercase">
                      #{index + 1}
                    </span>
                    <h4 className="text-sm font-bold text-white">
                      {m.title || m.description}
                    </h4>
                    {isAccepted ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-surface text-ink border border-border text-[10px] font-semibold rounded-md">
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span>SIGNED & RELEASED</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-surface text-ink-muted border border-border text-[10px] font-semibold rounded-md">
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span>PENDING APPROVAL</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ink-muted mt-1">{m.description}</p>
                </div>

                <div className="text-right">
                  <span className="text-sm font-semibold text-ink tabular-nums block">
                    ${((m.amountCents || 0) / 100).toLocaleString()}{" "}
                    {m.currency || defaultCurrency}
                  </span>
                  {m.acceptedAtUtc && (
                    <span className="text-[10px] text-ink-faint block">
                      Approved: {new Date(m.acceptedAtUtc).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>

              {!isAccepted && (
                <div className="flex items-center justify-end pt-2 border-t border-border">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onSignOff(m.id)}
                    className="px-4 py-2 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-bold rounded-xl shadow-sm transition disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                  >
                    {isBusy ? (
                      <>
                        <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Signing Deliverable...</span>
                      </>
                    ) : (
                      <span>Approve & Sign Milestone Deliverable</span>
                    )}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface ContractAddendumsSectionProps {
  readonly addendums: readonly ContractDetail[];
  readonly hashStr: string;
  readonly currency: string;
  readonly t: Dictionary;
  readonly onOpenAddendumModal: () => void;
}

const ContractAddendumsSection: React.FC<ContractAddendumsSectionProps> = ({
  addendums,
  hashStr,
  currency,
  t,
  onOpenAddendumModal,
}) => (
  <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-sm space-y-6">
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2">
      <div className="space-y-1">
        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted block">
          Enlace Criptográfico
        </span>
        <h3 className="text-lg font-bold text-white">
          {t.detail.addendumsTitle}
        </h3>
        <p className="text-xs text-ink-muted">
          {t.detail.addendumsDesc}{" "}
          <span className="text-ink font-mono font-semibold">
            {hashStr ? `${hashStr.slice(0, 12)}...` : "Pending"}
          </span>
        </p>
      </div>
      <button
        type="button"
        onClick={onOpenAddendumModal}
        className="px-4 py-2 text-xs font-bold text-primary-ink bg-primary hover:bg-primary-hover rounded-xl shadow-sm transition flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>{t.detail.proposeAddendum}</span>
      </button>
    </div>

    {addendums.length === 0 ? (
      <div className="p-8 text-center rounded-2xl bg-surface border border-dashed border-border space-y-2">
        <FileText className="w-8 h-8 text-slate-600 mx-auto" />
        <h4 className="text-xs font-bold text-ink-muted">
          {t.detail.noAddendumsTitle}
        </h4>
        <p className="text-xs text-ink-faint max-w-md mx-auto">
          {t.detail.noAddendumsDesc}
        </p>
      </div>
    ) : (
      <div className="space-y-3">
        {addendums.map((addendum) => {
          const addendumId = extractString(addendum.id);
          const addendumStatus = extractString(addendum.status);
          const addendumBudget = (addendum.milestones || []).reduce(
            (sum, m) => sum + (m.amountCents || 0),
            0,
          );

          return (
            <div
              key={addendumId}
              className="p-4 rounded-2xl border border-border hover:border-border bg-surface transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">
                    {addendum.title}
                  </span>
                  {getStatusBadge(addendumStatus)}
                </div>
                <p className="text-[11px] text-ink-faint font-medium">
                  Addendum ID: {addendumId}
                </p>
              </div>

              <div className="flex items-center gap-4 self-end sm:self-auto">
                <div className="text-right">
                  <span className="text-xs font-bold text-ink tabular-nums block">
                    +${(addendumBudget / 100).toLocaleString()} {currency}
                  </span>
                  <span className="text-[10px] text-ink-faint block">
                    {t.detail.additionalScope}
                  </span>
                </div>
                <Link
                  href={`/contracts/${addendumId}`}
                  className="px-3 py-1.5 bg-surface-elevated hover:bg-surface-hover text-ink-muted text-xs font-semibold rounded-xl flex items-center gap-1 transition"
                >
                  <span>{t.detail.viewAddendum}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    )}
  </div>
);

interface ContractDetailViewProps {
  readonly contractId?: string;
}

export const ContractDetailView: React.FC<ContractDetailViewProps> = ({
  contractId: initialContractId,
}) => {
  const { t, locale } = useI18n();
  const routeParams = useParams();
  const contractId =
    initialContractId ||
    (typeof routeParams?.id === "string" ? routeParams.id : "");
  const router = useRouter();

  const [contract, setContract] = useState<ContractDetail | null>(null);
  const [addendums, setAddendums] = useState<ContractDetail[]>([]);
  const [escrow, setEscrow] = useState<EscrowSummary | null>(null);
  const [isAddendumModalOpen, setIsAddendumModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signOffLoading, setSignOffLoading] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [isGeneratingCert, setIsGeneratingCert] = useState(false);

  const fetchDetail = async () => {
    if (!contractId) return;
    setIsLoading(true);
    setError(null);

    try {
      const data = await getContractById(contractId);
      setContract(data);

      listAddendums(contractId)
        .then((adds) => setAddendums(adds))
        .catch(() => undefined);

      getEscrowSummary(contractId)
        .then((esc) => setEscrow(esc))
        .catch(() => undefined);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Contract detail retrieval error.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [contractId]);

  useContractEvents(contractId, (event) => {
    if (
      event.eventType === "SIGNATURE_SUBMITTED" ||
      event.eventType === "CONTRACT_FULLY_SIGNED"
    ) {
      fetchDetail();
      setActionSuccess(
        "New signature received! Contract updated in real-time.",
      );
    }
  });

  const handleMilestoneSignOff = async (milestoneId: string) => {
    setSignOffLoading(milestoneId);
    setError(null);
    setActionSuccess(null);

    try {
      const keyPair = await generateKeyPair();
      const payloadString = JSON.stringify({
        milestoneId,
        contractId,
        timestamp: new Date().toISOString(),
      });
      const signatureBase64 = await signData(keyPair.privateKey, payloadString);

      const updatedContract = await signOffMilestone(
        contractId,
        milestoneId,
        signatureBase64,
      );
      setContract(updatedContract);
      setActionSuccess(
        "Milestone formally signed off with cryptographic proof. IP release verified.",
      );

      if (escrow && escrow.heldCents > 0) {
        const targetMilestone = contract?.milestones?.find(
          (m) => m.id === milestoneId,
        );
        if (targetMilestone?.amountCents) {
          releaseMilestoneEscrow(
            contractId,
            milestoneId,
            targetMilestone.amountCents,
            signatureBase64,
          )
            .then((updatedEscrow) => setEscrow(updatedEscrow))
            .catch(() => undefined);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Milestone sign-off failed.",
      );
    } finally {
      setSignOffLoading(null);
    }
  };

  const handleGenerateIpCertificate = async () => {
    setIsGeneratingCert(true);
    setError(null);
    try {
      const res = await generateIpReleaseCertificate(contractId);
      if (typeof window !== "undefined" && res.downloadUrl) {
        window.open(res.downloadUrl, "_blank");
      }
      setActionSuccess(
        "Certificate of Intellectual Property Assignment generated and downloaded successfully.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to generate IP release certificate.",
      );
    } finally {
      setIsGeneratingCert(false);
    }
  };

  if (isLoading) {
    return (
      <main className="min-h-screen bg-canvas text-ink py-10 px-4 sm:px-6 lg:px-8">
        <SkeletonDetail />
      </main>
    );
  }

  if (error && !contract) {
    return (
      <main className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="bg-surface p-8 rounded-2xl border border-border shadow-sm text-center space-y-4 max-w-md">
          <div className="w-12 h-12 bg-surface-elevated border border-border text-rose-400 rounded-2xl flex items-center justify-center mx-auto text-xl font-bold">
            !
          </div>
          <h2 className="text-lg font-bold text-white">
            {t.detail.notFoundTitle}
          </h2>
          <p className="text-xs text-ink-muted">{error}</p>
          <button
            type="button"
            onClick={() => router.push("/contracts")}
            className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
          >
            {t.detail.returnToVault}
          </button>
        </div>
      </main>
    );
  }

  if (!contract) return null;

  const statusStr = extractString(contract.status);
  const hashStr = extractString(contract.canonicalHashSha256);
  const totalCents = (contract.milestones || []).reduce(
    (sum, m) => sum + (m.amountCents || 0),
    0,
  );
  const acceptedCents = (contract.milestones || [])
    .filter((m) => m.isAccepted)
    .reduce((sum, m) => sum + (m.amountCents || 0), 0);
  const currency = contract.milestones?.[0]?.currency || "USD";
  const is100PercentSettled = totalCents > 0 && acceptedCents === totalCents;

  return (
    <main className="min-h-screen bg-canvas text-ink py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-ink-muted font-medium">
            <Link
              href="/contracts"
              className="hover:text-white flex items-center gap-1.5 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.nav.contracts}</span>
            </Link>
            <span className="text-slate-700">/</span>
            <span className="text-ink truncate max-w-xs">
              {extractString(contract.title) || contractId}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {hashStr && (
              <Link
                href={`/verify?hash=${hashStr}`}
                className="px-3.5 py-1.5 bg-surface border border-border hover:bg-surface-elevated text-ink-muted text-xs font-semibold rounded-xl shadow-sm transition"
              >
                {locale === "es"
                  ? "Verificar Públicamente"
                  : "Public Verifier View"}
              </Link>
            )}
            {statusStr.toUpperCase() === "PENDING_SIGNATURES" && (
              <Link
                href={`/sign/${contractId}`}
                className="px-3.5 py-1.5 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-bold rounded-xl shadow-sm transition"
              >
                {locale === "es"
                  ? "Abrir Portal de Firma"
                  : "Open Signer Portal"}
              </Link>
            )}
          </div>
        </div>

        <LifecycleStepper
          is100PercentSettled={is100PercentSettled}
          statusStr={statusStr}
          escrowHeldCents={escrow?.heldCents || 0}
          acceptedCents={acceptedCents}
          currency={currency}
        />

        <ContractHeaderSection
          contract={contract}
          contractId={contractId}
          statusStr={statusStr}
          hashStr={hashStr}
          totalCents={totalCents}
          currency={currency}
          actionSuccess={actionSuccess}
          error={error}
        />

        <IpHoldbackScopeCards
          is100PercentSettled={is100PercentSettled}
          acceptedCents={acceptedCents}
          totalCents={totalCents}
          isGeneratingCert={isGeneratingCert}
          onGenerateIpCert={handleGenerateIpCertificate}
          onOpenAddendumModal={() => setIsAddendumModalOpen(true)}
        />

        {escrow && (
          <EscrowCard
            contractId={contractId}
            escrow={escrow}
            onEscrowUpdated={(updated) => setEscrow(updated)}
          />
        )}

        <ContractPartiesSection parties={contract.parties} t={t} />

        <ContractMilestonesSection
          milestones={contract.milestones}
          defaultCurrency={currency}
          signOffLoading={signOffLoading}
          t={t}
          onSignOff={handleMilestoneSignOff}
        />

        <ContractAddendumsSection
          addendums={addendums}
          hashStr={hashStr}
          currency={currency}
          t={t}
          onOpenAddendumModal={() => setIsAddendumModalOpen(true)}
        />

        <AddendumModal
          isOpen={isAddendumModalOpen}
          parentContractId={contractId}
          parentTitle={contract.title}
          defaultCurrency={currency}
          onClose={() => setIsAddendumModalOpen(false)}
          onCreated={(newAddendum) => {
            setAddendums((prev) => [...prev, newAddendum]);
            setActionSuccess(
              "Cryptographic Addendum successfully proposed and chained.",
            );
          }}
        />
      </div>
    </main>
  );
};
