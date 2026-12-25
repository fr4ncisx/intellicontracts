"use client";

import React, { useState, useTransition, useEffect, useCallback } from "react";
import { X } from "lucide-react";
import { createAddendum, type ContractDetail } from "../services/contract-api";
import { ClientErrorAlert } from "@/shared/components/ClientErrorAlert";

interface AddendumModalProps {
  readonly isOpen: boolean;
  readonly parentContractId: string;
  readonly parentTitle: string;
  readonly defaultCurrency?: string;
  readonly onClose: () => void;
  readonly onCreated: (newAddendum: ContractDetail) => void;
}

export const AddendumModal: React.FC<AddendumModalProps> = ({
  isOpen,
  parentContractId,
  parentTitle,
  defaultCurrency = "USD",
  onClose,
  onCreated,
}) => {
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [scopeDescription, setScopeDescription] = useState("");
  const [additionalBudget, setAdditionalBudget] = useState<number>(1000);
  const [verificationPin, setVerificationPin] = useState("");
  const [milestoneDesc, setMilestoneDesc] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    },
    [onClose],
  );

  useEffect(() => {
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!title.trim()) {
      setErrorMessage("Addendum title is required.");
      return;
    }
    if (!scopeDescription.trim()) {
      setErrorMessage(
        "Detailed scope description is required for legal enforceability.",
      );
      return;
    }
    if (!/^\d{6}$/.test(verificationPin)) {
      setErrorMessage(
        "Verification PIN must consist of exactly 6 numeric digits.",
      );
      return;
    }

    startTransition(async () => {
      try {
        const milestones = milestoneDesc.trim()
          ? [
              {
                description: milestoneDesc.trim(),
                amountCents: Math.round(additionalBudget * 100),
                currency: defaultCurrency,
              },
            ]
          : [];

        const result = await createAddendum(parentContractId, {
          title: title.trim(),
          scopeDescription: scopeDescription.trim(),
          additionalBudget: Number(additionalBudget),
          currency: defaultCurrency,
          verificationPin: verificationPin.trim(),
          milestones,
        });

        onCreated(result);
        onClose();
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Failed to register cryptographic addendum.",
        );
      }
    });
  };

  return (
    <dialog
      open
      aria-labelledby="addendum-modal-title"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55 backdrop-blur-md w-full h-full m-0 max-w-none max-h-none border-none"
    >
      <div className="bg-surface border border-border rounded-2xl shadow-sm max-w-xl w-full p-6 sm:p-8 space-y-6 overflow-y-auto max-h-[90vh] text-ink">
        <div className="flex items-start justify-between border-b border-border pb-4">
          <div>
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">
              Cryptographically Chained Amendment
            </span>
            <h2
              id="addendum-modal-title"
              className="text-xl font-bold text-white mt-0.5"
            >
              Propose Contract Addendum
            </h2>
            <p className="text-xs text-ink-muted mt-1">
              Parent Document:{" "}
              <span className="font-semibold text-ink">{parentTitle}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="text-ink-muted hover:text-white rounded-xl p-1.5 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="addendum-title"
              className="block text-xs font-bold text-ink-muted mb-1"
            >
              Addendum Title <span className="text-rose-400">*</span>
            </label>
            <input
              id="addendum-title"
              type="text"
              required
              placeholder="e.g. Addendum #1: Cloud Security Review & IaC Automation"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-surface border border-border rounded-xl p-3 text-xs text-white placeholder-ink-faint focus:ring-2 focus:ring-trust/30 focus:border-border-focus focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="addendum-scope"
              className="block text-xs font-bold text-ink-muted mb-1"
            >
              Scope of Amendment & Deliverables{" "}
              <span className="text-rose-400">*</span>
            </label>
            <textarea
              id="addendum-scope"
              required
              rows={3}
              placeholder="Specify deliverable variances, additional requirements, and architectural milestones..."
              value={scopeDescription}
              onChange={(e) => setScopeDescription(e.target.value)}
              className="w-full bg-surface border border-border rounded-xl p-3 text-xs text-white placeholder-ink-faint focus:ring-2 focus:ring-trust/30 focus:border-border-focus focus:outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="addendum-budget"
                className="block text-xs font-bold text-ink-muted mb-1"
              >
                Additional Budget ({defaultCurrency}){" "}
                <span className="text-rose-400">*</span>
              </label>
              <input
                id="addendum-budget"
                type="number"
                min={0}
                step={50}
                required
                value={additionalBudget}
                onChange={(e) =>
                  setAdditionalBudget(Math.max(0, Number(e.target.value)))
                }
                className="w-full bg-surface border border-border rounded-xl p-3 text-xs text-white focus:ring-2 focus:ring-trust/30 focus:border-border-focus focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="addendum-pin"
                className="block text-xs font-bold text-ink-muted mb-1"
              >
                Security 6-Digit PIN <span className="text-rose-400">*</span>
              </label>
              <input
                id="addendum-pin"
                type="text"
                required
                maxLength={6}
                placeholder="6-digit PIN"
                value={verificationPin}
                onChange={(e) =>
                  setVerificationPin(
                    e.target.value.replace(/\D/g, "").slice(0, 6),
                  )
                }
                className="w-full bg-surface border border-border rounded-xl p-3 text-xs text-white font-bold text-center tracking-widest focus:ring-2 focus:ring-trust/30 focus:border-border-focus focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="addendum-milestone"
              className="block text-xs font-bold text-ink-muted mb-1"
            >
              Associated Milestone Deliverable (Optional)
            </label>
            <input
              id="addendum-milestone"
              type="text"
              placeholder="e.g. Acceptance of SOC2 Compliance Report and Staging Deployment"
              value={milestoneDesc}
              onChange={(e) => setMilestoneDesc(e.target.value)}
              className="w-full bg-surface border border-border rounded-xl p-3 text-xs text-white placeholder-ink-faint focus:ring-2 focus:ring-trust/30 focus:border-border-focus focus:outline-none"
            />
          </div>

          <ClientErrorAlert
            error={errorMessage}
            onDismiss={() => setErrorMessage(null)}
          />

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-xs font-semibold text-ink-muted hover:text-white bg-surface-elevated hover:bg-surface-hover rounded-xl transition cursor-pointer border border-border"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-2.5 text-xs font-bold text-primary-ink bg-primary hover:bg-primary-hover rounded-xl shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer"
            >
              {isPending ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Sealing Amendment...</span>
                </>
              ) : (
                <span>Register & Chain Addendum</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
};
