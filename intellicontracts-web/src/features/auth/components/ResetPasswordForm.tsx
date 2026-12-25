"use client";

import React, { useState, useTransition, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { KeyRound, CheckCircle2, ArrowLeft, AlertCircle } from "lucide-react";
import { resetPassword } from "../services/auth-api";
import { useI18n } from "@/shared/i18n/i18n-context";
import { LoadingSpinner } from "@/shared/components/LoadingSkeleton";
import { ResetPasswordSchema } from "@intellicontracts/schemas";
import { safeValidate } from "@/shared/utils/zod-helpers";
import { ClientErrorAlert } from "@/shared/components/ClientErrorAlert";

function ResetPasswordFormContent() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [isPending, startTransition] = useTransition();
  const [isSuccess, setIsSuccess] = useState(false);
  const [formError, setFormError] = useState<unknown>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (!token) {
    return (
      <div className="w-full max-w-md mx-auto p-6 sm:p-8 rounded-2xl bg-surface border border-border shadow-sm text-ink animate-fade-in-up text-center">
        <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-border flex items-center justify-center text-amber-400 mx-auto shadow-sm mb-4">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-white tracking-tight mb-2">
          {t.errors.notFoundTitle}
        </h1>
        <p className="text-xs text-ink-muted mb-6">{t.errors.notFoundDesc}</p>
        <Link
          href="/forgot-password"
          className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-primary hover:bg-primary-hover text-primary-ink text-sm font-bold shadow-sm transition cursor-pointer"
        >
          <span>{t.auth.sendResetLinkBtn}</span>
        </Link>
      </div>
    );
  }

  const handleSubmitAction = (formData: FormData) => {
    setFormError(null);
    setFieldErrors({});

    const newPassword = (formData.get("newPassword") as string) ?? "";
    const validation = safeValidate(ResetPasswordSchema, {
      token,
      newPassword,
    });

    if (!validation.success) {
      setFieldErrors(validation.errors);
      setFormError(
        validation.errors.newPassword ||
          validation.errors.token ||
          t.clientErrors.passwordRequirementsMsg,
      );
      return;
    }

    startTransition(async () => {
      try {
        await resetPassword(validation.data);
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
          Contraseña Actualizada
        </h1>
        <p className="text-sm text-ink-muted mb-6">
          Tu contraseña ha sido actualizada con éxito. Ya puedes iniciar sesión
          con tus nuevas credenciales.
        </p>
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
          <KeyRound className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-semibold text-white tracking-tight">
          {t.auth.resetPasswordTitle}
        </h1>
        <p className="text-xs text-ink-muted mt-2 leading-relaxed">
          {t.auth.resetPasswordDesc}
        </p>
      </div>

      <ClientErrorAlert
        error={formError}
        onDismiss={() => setFormError(null)}
      />

      <form action={handleSubmitAction} className="space-y-5">
        <div>
          <label
            htmlFor="new-password"
            className="block text-xs font-semibold text-ink-muted mb-1.5"
          >
            {t.auth.newPasswordLabel} <span className="text-rose-400">*</span>
          </label>
          <input
            id="new-password"
            name="newPassword"
            type="password"
            required
            autoComplete="new-password"
            placeholder={t.auth.newPasswordPlaceholder}
            className={`w-full px-4 py-2.5 rounded-xl bg-surface border text-white placeholder-ink-faint text-sm focus:outline-none focus:ring-1 transition ${
              fieldErrors.newPassword
                ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                : "border-border focus:border-border-focus focus:ring-trust/30"
            }`}
          />
          {fieldErrors.newPassword && (
            <span className="text-rose-400 text-xs mt-1 block">
              {fieldErrors.newPassword}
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
            t.auth.resetPasswordBtn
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

export function ResetPasswordForm() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-md mx-auto p-8 rounded-2xl bg-surface border border-border flex items-center justify-center">
          <LoadingSpinner size="md" />
        </div>
      }
    >
      <ResetPasswordFormContent />
    </Suspense>
  );
}
