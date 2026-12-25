"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SignatureCanvas } from "./SignatureCanvas";
import { PinModal } from "./PinModal";
import {
  generateKeyPair,
  exportPublicKey,
  signData,
} from "../../crypto/engine/webCrypto";
import { storeKeyPair } from "../../crypto/storage/indexedDbKeystore";
import {
  unlockPublicContract,
  submitClientSignature,
} from "../../contracts/services/contract-api";
import { canonicalize } from "../../crypto/canonicalizer/rfc8785";
import {
  CheckCircle2,
  ShieldCheck,
  FileCheck2,
  FileText,
  Check,
  Copy,
} from "lucide-react";
import { useI18n } from "@/shared/i18n/i18n-context";
import type { Dictionary } from "@/shared/i18n/types";
import { ClientErrorAlert } from "@/shared/components/ClientErrorAlert";

export interface UnmaskedContract {
  readonly id: string;
  readonly title: string;
  readonly category: string;
  readonly status: string;
  readonly expiresAtUtc: string;
  readonly canonicalHashSha256?: string;
  readonly canonicalPayload: Record<string, unknown>;
  readonly parties: readonly {
    readonly role: string;
    readonly legalName: string;
    readonly email: string;
  }[];
}

interface SignerPortalProps {
  readonly contractId: string;
  readonly initialTitle?: string;
}

function extractStringValue(val: unknown): string {
  if (typeof val === "string") return val;
  if (val && typeof val === "object") {
    const record = val as { readonly value?: unknown };
    if (typeof record.value === "string") return record.value;
  }
  return "";
}

function mapUnmaskedDataToContract(
  data: Awaited<ReturnType<typeof unlockPublicContract>>,
): UnmaskedContract {
  return {
    id: extractStringValue(data.id),
    title: data.title,
    category: data.category || "IT_SERVICES",
    status: extractStringValue(data.status),
    expiresAtUtc: data.expiresAtUtc,
    canonicalHashSha256:
      extractStringValue(data.canonicalHashSha256) || undefined,
    canonicalPayload: data.canonicalPayload,
    parties: data.parties.map((p) => ({
      role: p.role,
      legalName: p.legalName || p.email,
      email: p.email,
    })),
  };
}

interface SignerPartiesGridProps {
  readonly parties: UnmaskedContract["parties"];
  readonly t: Dictionary;
}

const SignerPartiesGrid: React.FC<SignerPartiesGridProps> = ({
  parties,
  t,
}) => (
  <div>
    <h3 className="text-xs font-bold text-ink-muted uppercase tracking-wider mb-3">
      {t.signing.partiesTitle}
    </h3>
    <div className="grid sm:grid-cols-2 gap-4">
      {parties.map((p, idx) => (
        <div
          key={`${p.role}-${idx}`}
          className="bg-surface border border-border p-4 rounded-2xl space-y-1 text-xs"
        >
          <span className="text-[10px] font-semibold text-ink-muted uppercase tracking-wider">
            {p.role === "ISSUER" || p.role === "ISSUER_FREELANCER"
              ? t.signing.issuerRole
              : t.signing.recipientRole}
          </span>
          <p className="text-white font-bold text-sm">
            {p.legalName || p.email}
          </p>
          <p className="text-ink-muted text-xs">{p.email}</p>
        </div>
      ))}
    </div>
  </div>
);

interface SignerPayloadInspectorProps {
  readonly canonicalPayload: Record<string, unknown>;
  readonly canonicalHashSha256?: string;
  readonly t: Dictionary;
}

const SignerPayloadInspector: React.FC<SignerPayloadInspectorProps> = ({
  canonicalPayload,
  canonicalHashSha256,
  t,
}) => {
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xs font-bold text-ink-muted uppercase tracking-wider mb-3">
          {t.signing.scopeTitle}
        </h3>
        <div className="bg-canvas border border-border rounded-2xl p-5 space-y-4 text-xs">
          {Object.entries(canonicalPayload).map(([key, value]) => {
            const formattedKey = key
              .replaceAll(/([A-Z])/g, " $1")
              .replace(/^./, (str) => str.toUpperCase());

            if (typeof value === "object" && value !== null) {
              return (
                <div
                  key={key}
                  className="space-y-1.5 border-b border-slate-900 pb-3 last:border-0 last:pb-0"
                >
                  <span className="text-ink-muted font-semibold uppercase text-[10px]">
                    {formattedKey}
                  </span>
                  <div className="p-3 bg-surface rounded-xl text-ink">
                    {JSON.stringify(value, null, 2)}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={key}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 border-b border-slate-900 pb-3 last:border-0 last:pb-0"
              >
                <span className="text-ink-muted font-semibold uppercase text-[10px]">
                  {formattedKey}
                </span>
                <span className="text-ink font-medium text-xs break-all">
                  {String(value)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-surface border border-border rounded-2xl p-4 text-xs space-y-2 text-ink-muted">
        <span className="text-xs font-bold text-white block">
          {t.signing.legalGuaranteesTitle}
        </span>
        <p className="text-[11px] text-ink-muted leading-relaxed">
          {t.signing.legalGuaranteesDesc}
        </p>
      </div>

      <div className="pt-2">
        <button
          type="button"
          onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
          className="text-xs text-ink-muted hover:text-trust transition flex items-center gap-1.5 cursor-pointer"
        >
          <span>
            {showTechnicalDetails
              ? t.signing.hideTechDetails
              : t.signing.showTechDetails}
          </span>
        </button>
        {showTechnicalDetails && (
          <div className="mt-3 p-4 bg-canvas border border-border rounded-2xl text-[11px] space-y-2">
            <span className="text-ink-faint font-bold block">
              {t.signing.cryptoFingerprint}: {canonicalHashSha256 || "N/A"}
            </span>
            <pre className="text-ink-muted overflow-x-auto p-2 bg-surface rounded-xl font-mono text-[10px]">
              {JSON.stringify(canonicalPayload, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};

interface SignerExecutionSectionProps {
  readonly isVisible: boolean;
  readonly visualSignature: { dataUrl: string; hashSha256: string } | null;
  readonly isSigning: boolean;
  readonly signingError?: string;
  readonly t: Dictionary;
  readonly locale: string;
  readonly onSignatureCaptured: (dataUrl: string, hashSha256: string) => void;
  readonly onExecute: () => void;
}

const SignerExecutionSection: React.FC<SignerExecutionSectionProps> = ({
  isVisible,
  visualSignature,
  isSigning,
  signingError,
  t,
  locale,
  onSignatureCaptured,
  onExecute,
}) => {
  if (!isVisible) return null;

  return (
    <div className="bg-surface rounded-2xl shadow-sm p-6 sm:p-8 border border-border flex flex-col gap-6">
      <div className="p-4 rounded-2xl bg-surface-elevated border border-border text-xs text-ink-muted flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-ink-muted shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-white">
            {locale === "es"
              ? "Firma Digital Criptográfica (Zero-Knowledge)"
              : "Zero-Knowledge Cryptographic Signature"}
          </p>
          <p className="text-[11px] text-ink-muted leading-relaxed">
            {locale === "es"
              ? "Tu firma se genera en este dispositivo con el estándar W3C WebCrypto (curva P-256). Tu clave privada nunca abandona tu navegador ni viaja por la red."
              : "Your signature is computed locally using W3C WebCrypto standard (P-256 curve). Your private key never leaves your browser."}
          </p>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-bold text-white">
          {t.signing.captureSignatureTitle}
        </h3>
        <p className="text-xs text-ink-muted mt-1">
          {t.signing.captureSignatureDesc}
        </p>
      </div>

      <SignatureCanvas onSignatureCaptured={onSignatureCaptured} />

      {visualSignature && (
        <div className="flex items-center gap-3 p-4 bg-surface-elevated border border-border border-l-2 border-l-success text-ink rounded-2xl text-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>
            {t.signing.signatureBoundLabel}{" "}
            <span className="font-mono font-semibold tracking-tight">
              {visualSignature.hashSha256.slice(0, 16)}...
            </span>
          </span>
        </div>
      )}

      <ClientErrorAlert error={signingError} />

      <div className="border-t border-border pt-4">
        <button
          type="button"
          disabled={!visualSignature || isSigning}
          onClick={onExecute}
          className="w-full py-4 bg-primary hover:bg-primary-hover text-primary-ink font-bold rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2 shadow-sm cursor-pointer"
        >
          {isSigning
            ? t.signing.signingWebCryptoProgress
            : t.signing.signWebCryptoBtn}
        </button>
      </div>
    </div>
  );
};

interface SignerSuccessCardProps {
  readonly isExecuted: boolean;
  readonly savedIdentity: boolean;
  readonly contractId: string;
  readonly t: Dictionary;
  readonly locale: string;
}

const SignerSuccessCard: React.FC<SignerSuccessCardProps> = ({
  isExecuted,
  savedIdentity,
  contractId,
  t,
  locale,
}) => {
  const [copiedId, setCopiedId] = useState(false);
  if (!isExecuted) return null;

  const handleCopyId = () => {
    navigator.clipboard.writeText(contractId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  return (
    <div className="bg-surface rounded-2xl shadow-sm p-8 border border-border text-center flex flex-col items-center gap-5 animate-fade-in-up">
      <div className="w-16 h-16 bg-surface-elevated border border-border text-emerald-400 rounded-2xl flex items-center justify-center">
        <ShieldCheck className="w-8 h-8 text-emerald-400" />
      </div>
      <div className="space-y-1">
        <h2 className="text-2xl font-bold text-white">
          {t.signing.fullyExecutedTitle}
        </h2>
        <p className="text-ink-muted text-sm max-w-md leading-relaxed">
          {t.signing.fullyExecutedDesc}
        </p>
      </div>

      <div className="w-full max-w-md p-4 rounded-2xl bg-surface-elevated border border-border text-left space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
            {t.verify.verificationIdLabel}
          </span>
          <button
            type="button"
            onClick={handleCopyId}
            className="text-[11px] text-ink-muted hover:text-ink font-semibold cursor-pointer inline-flex items-center gap-1"
          >
            {copiedId ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-ink">{t.common.copied}</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3 text-ink-muted" />
                <span>{t.common.copy}</span>
              </>
            )}
          </button>
        </div>
        <p className="font-mono text-xs text-ink font-semibold break-all select-all">
          {contractId}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href={`/verify?id=${contractId}`}
          className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-bold rounded-xl shadow-sm transition flex items-center gap-1.5 cursor-pointer"
        >
          <FileCheck2 className="w-4 h-4" />
          <span>
            {locale === "es"
              ? "Verificar en Portal Público"
              : "Verify in Public Portal"}
          </span>
        </Link>
        <a
          href={`/api/v1/contracts/${contractId}/pdf`}
          target="_blank"
          rel="noopener noreferrer"
          className="px-5 py-2.5 bg-surface hover:bg-surface-elevated text-ink border border-border text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
        >
          <FileText className="w-4 h-4" />
          <span>{t.verify.downloadPdfBtn}</span>
        </a>
      </div>

      {savedIdentity && (
        <p className="text-xs text-ink-faint mt-2">
          {t.signing.ephemeralIdentityBackedUp}
        </p>
      )}
    </div>
  );
};

export const SignerPortal: React.FC<Readonly<SignerPortalProps>> = ({
  contractId,
  initialTitle = "Confidential Agreement",
}) => {
  const { t, locale } = useI18n();
  const [isPinModalOpen, setIsPinModalOpen] = useState(true);
  const [isUnmasking, setIsUnmasking] = useState(false);
  const [unmaskError, setUnmaskError] = useState<string | undefined>();
  const [contract, setContract] = useState<UnmaskedContract | null>(null);
  const [enteredPin, setEnteredPin] = useState<string>("");

  const [visualSignature, setVisualSignature] = useState<{
    dataUrl: string;
    hashSha256: string;
  } | null>(null);
  const [isSigning, setIsSigning] = useState(false);
  const [signingError, setSigningError] = useState<string | undefined>();
  const [isExecuted, setIsExecuted] = useState(false);
  const [savedIdentity, setSavedIdentity] = useState(false);

  const handleUnlockWithPin = async (pin: string) => {
    setIsUnmasking(true);
    setUnmaskError(undefined);

    try {
      const data = await unlockPublicContract(contractId, pin);
      setContract(mapUnmaskedDataToContract(data));
      setEnteredPin(pin);
      setIsPinModalOpen(false);
    } catch (err) {
      setUnmaskError(
        err instanceof Error
          ? err.message
          : "Invalid PIN or rate limit reached. Please check your invitation email.",
      );
    } finally {
      setIsUnmasking(false);
    }
  };

  const handleExecuteSignature = async () => {
    if (!contract || !visualSignature || !enteredPin) return;
    setIsSigning(true);
    setSigningError(undefined);

    try {
      const keyPair = await generateKeyPair();
      await storeKeyPair(keyPair);
      setSavedIdentity(true);

      const publicKeyJwk = await exportPublicKey(keyPair.publicKey);
      const canonicalPayloadString = canonicalize(contract.canonicalPayload);
      const digitalSignatureBase64 = await signData(
        keyPair.privateKey,
        canonicalPayloadString,
      );

      await submitClientSignature(contractId, {
        pin: enteredPin,
        signatureBase64: digitalSignatureBase64,
        publicKeyJwk,
      });

      setIsExecuted(true);
    } catch (err) {
      setSigningError(
        err instanceof Error ? err.message : "Cryptographic signing failed.",
      );
    } finally {
      setIsSigning(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6 flex flex-col gap-8 text-ink animate-fade-in-up">
      <PinModal
        isOpen={isPinModalOpen}
        onSubmitPin={handleUnlockWithPin}
        isSubmitting={isUnmasking}
        errorMessage={unmaskError}
      />

      <div className="bg-surface rounded-2xl p-6 sm:p-8 border border-border shadow-sm">
        <div className="flex justify-between items-start gap-4">
          <div>
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">
              {t.signing.portalTitle}
            </span>
            <h1 className="text-2xl font-semibold text-white mt-1">
              {contract ? contract.title : initialTitle}
            </h1>
          </div>
          <span className="px-2.5 py-1 text-xs font-medium rounded-md bg-surface-elevated text-ink-muted border border-border">
            {contract ? contract.status : "MASKED"}
          </span>
        </div>

        <div className="mt-6 space-y-6">
          {contract ? (
            <div className="space-y-6">
              <SignerPartiesGrid parties={contract.parties} t={t} />
              <SignerPayloadInspector
                canonicalPayload={contract.canonicalPayload}
                canonicalHashSha256={contract.canonicalHashSha256}
                t={t}
              />
            </div>
          ) : (
            <div className="p-8 bg-surface border border-border rounded-2xl text-center space-y-2 select-none">
              <p className="text-ink-muted font-semibold text-sm">
                {t.signing.unlockPinSubtitle}
              </p>
              <p className="text-xs text-ink-faint">{t.signing.maskedNotice}</p>
            </div>
          )}
        </div>
      </div>

      <SignerExecutionSection
        isVisible={Boolean(contract && !isExecuted)}
        visualSignature={visualSignature}
        isSigning={isSigning}
        signingError={signingError}
        t={t}
        locale={locale}
        onSignatureCaptured={(dataUrl, hashSha256) =>
          setVisualSignature({ dataUrl, hashSha256 })
        }
        onExecute={handleExecuteSignature}
      />

      <SignerSuccessCard
        isExecuted={isExecuted}
        savedIdentity={savedIdentity}
        contractId={contractId}
        t={t}
        locale={locale}
      />
    </div>
  );
};
