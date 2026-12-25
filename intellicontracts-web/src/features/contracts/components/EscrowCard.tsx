"use client";

import React, { useState, useTransition } from "react";
import { type EscrowSummary, depositEscrow } from "../services/contract-api";
import { useI18n } from "@/shared/i18n/i18n-context";

interface EscrowCardProps {
  readonly contractId: string;
  readonly escrow: EscrowSummary | null;
  readonly onEscrowUpdated: (updated: EscrowSummary) => void;
}

function getEscrowBadge(status: string, locale: string) {
  switch (status) {
    case "HOLDING":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md bg-surface-elevated text-ink border border-border">
          <span
            className="w-1.5 h-1.5 rounded-full bg-trust shrink-0"
            aria-hidden="true"
          />
          <span>
            {locale === "es"
              ? "100% ASEGURADO EN CUSTODIA"
              : "100% SECURED IN ESCROW"}
          </span>
        </span>
      );
    case "PARTIALLY_RELEASED":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md bg-surface-elevated text-ink border border-border">
          <span
            className="w-1.5 h-1.5 rounded-full bg-trust shrink-0"
            aria-hidden="true"
          />
          <span>
            {locale === "es" ? "PARCIALMENTE LIBERADO" : "PARTIALLY RELEASED"}
          </span>
        </span>
      );
    case "SETTLED":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md bg-surface-elevated text-ink border border-border">
          <span
            className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
            aria-hidden="true"
          />
          <span>{locale === "es" ? "100% LIQUIDADO" : "100% SETTLED"}</span>
        </span>
      );
    case "REFUNDED":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md bg-surface-elevated text-ink border border-border">
          <span
            className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0"
            aria-hidden="true"
          />
          <span>{locale === "es" ? "REEMBOLSADO" : "REFUNDED"}</span>
        </span>
      );
    case "UNFUNDED":
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md bg-surface-elevated text-ink-muted border border-border">
          <span
            className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"
            aria-hidden="true"
          />
          <span>
            {locale === "es"
              ? "PENDIENTE DE DEPÓSITO"
              : "AWAITING ESCROW DEPOSIT"}
          </span>
        </span>
      );
  }
}

function getTransactionBulletClass(type: string): string {
  if (type === "DEPOSIT") return "bg-trust";
  if (type === "RELEASE") return "bg-emerald-400";
  return "bg-rose-400";
}

interface EscrowDepositFormProps {
  readonly isOpen: boolean;
  readonly isPending: boolean;
  readonly depositAmount: number;
  readonly depositRef: string;
  readonly currency: string;
  readonly locale: string;
  readonly actionError: string | null;
  readonly onAmountChange: (amount: number) => void;
  readonly onRefChange: (ref: string) => void;
  readonly onClose: () => void;
  readonly onSubmit: (e: React.SubmitEvent<HTMLFormElement>) => void;
}

const EscrowDepositForm: React.FC<EscrowDepositFormProps> = ({
  isOpen,
  isPending,
  depositAmount,
  depositRef,
  currency,
  locale,
  actionError,
  onAmountChange,
  onRefChange,
  onClose,
  onSubmit,
}) => {
  if (!isOpen) return null;

  return (
    <form
      onSubmit={onSubmit}
      className="p-5 rounded-2xl bg-surface border border-border space-y-4 animate-fade-in-up"
    >
      <h4 className="text-xs font-bold text-white uppercase tracking-wider">
        {locale === "es"
          ? "Depositar Fondos del Cliente en Custodia"
          : "Deposit Client Funds to Escrow"}
      </h4>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="escrow-deposit-amount"
            className="block text-xs font-semibold text-ink-muted mb-1"
          >
            {locale === "es" ? "Monto a Depositar" : "Deposit Amount"} (
            {currency}) <span className="text-rose-400">*</span>
          </label>
          <input
            id="escrow-deposit-amount"
            type="number"
            min={1}
            required
            value={depositAmount}
            onChange={(e) =>
              onAmountChange(Math.max(1, Number(e.target.value)))
            }
            className="w-full bg-canvas border border-border rounded-xl p-2.5 text-xs text-white focus:ring-2 focus:ring-trust/30 focus:border-border-focus focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="escrow-deposit-ref"
            className="block text-xs font-semibold text-ink-muted mb-1"
          >
            {locale === "es"
              ? "Referencia de Transferencia / Método de Pago"
              : "Transfer Reference / Payment Method"}{" "}
            <span className="text-rose-400">*</span>
          </label>
          <input
            id="escrow-deposit-ref"
            type="text"
            required
            value={depositRef}
            onChange={(e) => onRefChange(e.target.value)}
            placeholder="e.g. Wire / Stripe ACH Transfer"
            className="w-full bg-canvas border border-border rounded-xl p-2.5 text-xs text-white placeholder-ink-faint focus:ring-2 focus:ring-trust/30 focus:border-border-focus focus:outline-none"
          />
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-surface-elevated border border-border border-l-2 border-l-danger text-ink text-xs font-semibold rounded-xl">
          {actionError}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-xs font-semibold text-ink-muted hover:text-white bg-surface-elevated border border-border rounded-xl transition cursor-pointer"
        >
          {locale === "es" ? "Cancelar" : "Cancel"}
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="px-5 py-2 text-xs font-bold text-primary-ink bg-primary hover:bg-primary-hover rounded-xl shadow-sm transition disabled:opacity-50 flex items-center gap-2 cursor-pointer"
        >
          {isPending ? (
            <>
              <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>
                {locale === "es"
                  ? "Procesando Depósito..."
                  : "Processing Deposit..."}
              </span>
            </>
          ) : (
            <span>
              {locale === "es"
                ? "Confirmar y Asegurar Depósito"
                : "Confirm & Secure Deposit"}
            </span>
          )}
        </button>
      </div>
    </form>
  );
};

interface EscrowAuditLedgerProps {
  readonly transactions: EscrowSummary["transactions"];
  readonly currency: string;
  readonly locale: string;
}

const EscrowAuditLedger: React.FC<EscrowAuditLedgerProps> = ({
  transactions,
  currency,
  locale,
}) => {
  if (transactions.length === 0) return null;

  return (
    <div className="space-y-3 pt-2 border-t border-border">
      <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted block">
        {locale === "es"
          ? "Libro Mayor de Auditoría de Custodia"
          : "Custody Audit Ledger"}
      </span>
      <div className="space-y-2">
        {transactions.map((tx) => (
          <div
            key={tx.id}
            className="flex items-center justify-between p-3 rounded-xl bg-surface border border-border text-xs"
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`w-2 h-2 rounded-full ${getTransactionBulletClass(tx.type)}`}
              />
              <span className="font-bold text-white">{tx.type}</span>
              <span className="text-ink-muted text-[11px]">{tx.reference}</span>
            </div>
            <div className="text-right">
              <span className="font-mono font-semibold tracking-tight text-ink tabular-nums">
                {tx.type === "DEPOSIT" ? "+" : "-"}$
                {((tx.amountCents || 0) / 100).toLocaleString()} {currency}
              </span>
              <span className="text-[10px] text-ink-faint block">
                {new Date(tx.timestampUtc).toLocaleDateString()}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const EscrowCard: React.FC<Readonly<EscrowCardProps>> = ({
  contractId,
  escrow,
  onEscrowUpdated,
}) => {
  const { locale } = useI18n();
  const [isPending, startTransition] = useTransition();
  const [isDepositOpen, setIsDepositOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState<number>(1000);
  const [depositRef, setDepositRef] = useState(
    locale === "es"
      ? "Transferencia Bancaria / Stripe"
      : "Wire / Stripe ACH Transfer",
  );
  const [actionError, setActionError] = useState<string | null>(null);

  if (!escrow) return null;

  const total = escrow.totalRequiredCents / 100;
  const held = escrow.heldCents / 100;
  const released = escrow.releasedCents / 100;
  const currency = escrow.currency || "USD";

  const heldPercent =
    total > 0 ? Math.min(100, Math.round((held / total) * 100)) : 0;
  const releasedPercent =
    total > 0 ? Math.min(100, Math.round((released / total) * 100)) : 0;

  const handleDepositSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setActionError(null);

    if (depositAmount <= 0) {
      setActionError(
        locale === "es"
          ? "El monto debe ser superior a cero."
          : "Deposit amount must be positive.",
      );
      return;
    }

    startTransition(async () => {
      try {
        const updated = await depositEscrow(
          contractId,
          Math.round(depositAmount * 100),
          depositRef,
        );
        onEscrowUpdated(updated);
        setIsDepositOpen(false);
      } catch (err) {
        if (err instanceof Error) {
          setActionError(err.message);
        } else if (locale === "es") {
          setActionError("Error al procesar el depósito.");
        } else {
          setActionError("Deposit failed.");
        }
      }
    });
  };

  return (
    <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-sm space-y-6 text-ink">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted block">
            {locale === "es" ? "Custodia Fintech" : "Fintech Custody"}
          </span>
          <h3 className="text-lg font-bold text-white">
            {locale === "es"
              ? "Custodia Criptográfica y Depósito en Garantía"
              : "Cryptographic Escrow Vault"}
          </h3>
          <p className="text-xs text-ink-muted">
            {locale === "es"
              ? "Fondos del cliente custodiados en depósito segregado hasta la liberación formal de cada hito."
              : "Client funds held in segregated custody until bilateral milestone cryptographic sign-off."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {getEscrowBadge(escrow.status, locale)}
          <button
            type="button"
            onClick={() => setIsDepositOpen(!isDepositOpen)}
            className="px-3.5 py-1.5 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
          >
            {locale === "es" ? "+ Fondear Custodia" : "+ Fund Escrow"}
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-xs font-semibold text-ink-muted">
          <span>
            {locale === "es"
              ? "Distribución de Custodia"
              : "Custody Allocation"}
          </span>
          <span className="text-ink tabular-nums">
            ${(released + held).toLocaleString()} of ${total.toLocaleString()}{" "}
            {currency} {locale === "es" ? "requeridos" : "Required"}
          </span>
        </div>
        <div className="w-full h-3.5 bg-surface rounded-full overflow-hidden flex border border-border">
          <div
            style={{ width: `${releasedPercent}%` }}
            className="bg-emerald-500 transition-colors duration-500"
            title={`Released: $${released.toLocaleString()}`}
          />
          <div
            style={{ width: `${heldPercent}%` }}
            className="bg-trust transition-colors duration-500"
            title={`Held: $${held.toLocaleString()}`}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-ink-muted pt-1">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
              <span>
                {locale === "es" ? "Liberado: " : "Released: "}
                <strong className="text-ink">
                  ${released.toLocaleString()}
                </strong>
              </span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-trust inline-block" />
              <span>
                {locale === "es" ? "En Custodia: " : "Held in Escrow: "}
                <strong className="text-ink">${held.toLocaleString()}</strong>
              </span>
            </span>
          </div>
          <span className="font-medium text-ink-muted">
            {locale === "es" ? "Pendiente: " : "Unfunded: "}$
            {Math.max(0, total - held - released).toLocaleString()}
          </span>
        </div>
      </div>

      <EscrowDepositForm
        isOpen={isDepositOpen}
        isPending={isPending}
        depositAmount={depositAmount}
        depositRef={depositRef}
        currency={currency}
        locale={locale}
        actionError={actionError}
        onAmountChange={setDepositAmount}
        onRefChange={setDepositRef}
        onClose={() => setIsDepositOpen(false)}
        onSubmit={handleDepositSubmit}
      />

      <EscrowAuditLedger
        transactions={escrow.transactions}
        currency={currency}
        locale={locale}
      />
    </div>
  );
};
