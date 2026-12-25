"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { Mail, CheckCircle2, ArrowLeft } from "lucide-react";
import { forgotPassword } from "../services/auth-api";
import { useI18n } from "@/shared/i18n/i18n-context";
import { LoadingSpinner } from "@/shared/components/LoadingSkeleton";
import { ForgotPasswordSchema } from "@intellicontracts/schemas";
import { safeValidate } from "@/shared/utils/zod-helpers";
import { ClientErrorAlert } from "@/shared/components/ClientErrorAlert";

export function ForgotPasswordForm() {
  const { t } = useI18n();
  const [isPending, startTransition] = useTransition();
  const [isSuccess, setIsSuccess] = useState(false);
  const [formError, setFormError] = useState<unknown>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmitAction = (formData: FormData) => {
    setFormError(null);
    setFieldErrors({});

    const email = (formData.get("email") as string)?.trim() ?? "";
    const validation = safeValidate(ForgotPasswordSchema, { email });

    if (!validation.success) {
      setFieldErrors(validation.errors);
      setFormError(validation.errors.email || t.clientErrors.invalidEmailMsg);
      return;
    }

    startTransition(async () => {
      try {
        await forgotPassword(validation.data.email);
        setIsSuccess(true);
      } catch (err) {
        setFormError(err);
      }
    });
  };

  if (isSuccess) {
    return (
      <div className="w-full max-w-md mx-auto p-6 sm:p-8 rounded-2xl bg-surface border border-border shadow-sm text-ink animate-fade-in-up text-center">
        <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-border flex items-center justify-center text-emerald-400 mx-auto shadow-sm mb-4">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-semibold text-white tracking-tight mb-2">
          {t.auth.forgotPasswordTitle}
        </h1>
        <p className="text-sm text-ink-muted mb-6">{t.auth.resetLinkSent}</p>
        <Link
          href="/login"
          className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-primary hover:bg-primary-hover text-primary-ink text-sm font-bold shadow-sm transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.auth.backToLogin}</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto p-6 sm:p-8 rounded-2xl bg-surface border border-border shadow-sm text-ink animate-fade-in-up">
      <div className="text-center mb-8">
        <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-border flex items-center justify-center text-ink-muted mx-auto shadow-sm mb-4">
          <Mail className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-semibold text-white tracking-tight">
          {t.auth.forgotPasswordTitle}
        </h1>
        <p className="text-xs text-ink-muted mt-2 leading-relaxed">
          {t.auth.forgotPasswordDesc}
        </p>
      </div>

      <ClientErrorAlert
        error={formError}
        onDismiss={() => setFormError(null)}
      />

      <form action={handleSubmitAction} className="space-y-5">
        <div>
          <label
            htmlFor="reset-email"
            className="block text-xs font-semibold text-ink-muted mb-1.5"
          >
            {t.auth.emailLabel} <span className="text-rose-400">*</span>
          </label>
          <input
            id="reset-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder={t.auth.emailPlaceholder}
            className={`w-full px-4 py-2.5 rounded-xl bg-surface border text-white placeholder-ink-faint text-sm focus:outline-none focus:ring-1 transition ${
              fieldErrors.email
                ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                : "border-border focus:border-border-focus focus:ring-trust/30"
            }`}
          />
          {fieldErrors.email && (
            <span className="text-rose-400 text-xs mt-1 block">
              {fieldErrors.email}
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full py-3 px-4 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 text-primary-ink text-sm font-bold shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
        >
          {isPending ? (
            <>
              <LoadingSpinner size="sm" />
              <span>{t.auth.verifying}</span>
            </>
          ) : (
            t.auth.sendResetLinkBtn
          )}
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-border text-center text-xs text-ink-muted">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-semibold text-trust hover:text-ink transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.auth.backToLogin}</span>
        </Link>
      </div>
    </div>
  );
}
