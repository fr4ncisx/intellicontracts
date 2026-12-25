"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { loginUser, verifyTwoFactor } from "../services/auth-api";
import { useAuthStore } from "../stores/auth-store";
import { useI18n } from "@/shared/i18n/i18n-context";
import { LoadingSpinner } from "@/shared/components/LoadingSkeleton";
import {
  LoginSchema,
  TwoFactorChallengeSchema,
} from "@intellicontracts/schemas";
import { safeValidate } from "@/shared/utils/zod-helpers";
import { ClientErrorAlert } from "@/shared/components/ClientErrorAlert";

export function LoginForm() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const { t, locale } = useI18n();
  const [isPending, startTransition] = useTransition();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<unknown>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isTwoFactorStep, setIsTwoFactorStep] = useState(false);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);

  const handleGoogleAuth = () => {
    setIsGoogleLoading(true);
    window.location.assign("/api/v1/auth/google");
  };

  const handleSubmitAction = (formData: FormData) => {
    setFormError(null);
    setFieldErrors({});

    const email = (formData.get("email") as string)?.trim() ?? "";
    const password = (formData.get("password") as string) ?? "";

    const validation = safeValidate(LoginSchema, { email, password });
    if (!validation.success) {
      setFieldErrors(validation.errors);
      setFormError(
        validation.errors.email ||
          validation.errors.password ||
          t.clientErrors.requiredFieldMsg,
      );
      return;
    }

    startTransition(async () => {
      try {
        const response = await loginUser(validation.data);
        if (response.requires2FA && response.challengeToken) {
          setChallengeToken(response.challengeToken);
          setIsTwoFactorStep(true);
          return;
        }

        if (response.accessToken !== undefined && response.user) {
          setAuth(response.accessToken, response.user);
          router.push("/contracts");
        }
      } catch (err) {
        setFormError(err);
      }
    });
  };

  const handleTwoFactorAction = (formData: FormData) => {
    setFormError(null);
    setFieldErrors({});

    if (!challengeToken) {
      setIsTwoFactorStep(false);
      return;
    }

    const code = (formData.get("code") as string)?.trim() ?? "";
    const validation = safeValidate(TwoFactorChallengeSchema, {
      challengeToken,
      code,
    });

    if (!validation.success) {
      setFieldErrors(validation.errors);
      setFormError(
        validation.errors.code || t.clientErrors.twoFactorRequiredMsg,
      );
      return;
    }

    startTransition(async () => {
      try {
        const response = await verifyTwoFactor({
          challengeToken,
          code: validation.data.code,
        });
        setAuth(response.accessToken, response.user);
        router.push("/contracts");
      } catch (err) {
        setFormError(err);
      }
    });
  };

  if (isTwoFactorStep) {
    return (
      <div className="w-full max-w-md mx-auto p-6 sm:p-8 rounded-2xl bg-surface bg-canvas border border-border shadow-sm text-ink animate-fade-in-up">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-border flex items-center justify-center text-ink-muted mx-auto shadow-sm mb-4">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">
            {t.auth.twoFactorTitle}
          </h1>
          <p className="text-xs text-ink-muted mt-2">{t.auth.twoFactorDesc}</p>
        </div>

        <ClientErrorAlert
          error={formError}
          onDismiss={() => setFormError(null)}
        />

        <form action={handleTwoFactorAction} className="space-y-5">
          <div>
            <label
              htmlFor="two-factor-code"
              className="block text-xs font-semibold text-ink-muted mb-1.5"
            >
              {t.auth.twoFactorCodeLabel}{" "}
              <span className="text-rose-400">*</span>
            </label>
            <input
              id="two-factor-code"
              name="code"
              type="text"
              required
              autoFocus
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              autoComplete="one-time-code"
              placeholder={t.auth.twoFactorCodePlaceholder}
              className={`w-full px-4 py-3 rounded-xl bg-surface border text-white tracking-widest text-center text-lg font-mono placeholder-zinc-600 focus:outline-none focus:ring-1 transition ${
                fieldErrors.code
                  ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                  : "border-border focus:border-border-focus focus:ring-trust/30"
              }`}
            />
            {fieldErrors.code && (
              <span className="text-rose-400 text-xs mt-1 block text-center">
                {fieldErrors.code}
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
              t.auth.verify2faBtn
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsTwoFactorStep(false);
              setChallengeToken(null);
              setFormError(null);
              setFieldErrors({});
            }}
            className="w-full py-2.5 text-center text-xs text-ink-muted hover:text-ink transition cursor-pointer"
          >
            {t.auth.backToLogin}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto p-6 sm:p-8 rounded-2xl bg-surface border border-border shadow-soft text-ink animate-fade-in-up">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-semibold text-ink tracking-tight">
          {t.auth.signInTitle}
        </h1>
        <p className="text-xs text-ink-muted mt-1.5">{t.auth.signInDesc}</p>
      </div>

      <div className="mb-6 space-y-5">
        <button
          type="button"
          disabled={isPending || isGoogleLoading}
          onClick={handleGoogleAuth}
          className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-border bg-surface-elevated hover:bg-surface-hover text-ink text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          <span>
            {isGoogleLoading
              ? locale === "es"
                ? "Redirigiendo a Google..."
                : "Redirecting to Google..."
              : t.auth.googleSignIn}
          </span>
        </button>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-surface px-3 text-ink-faint font-medium">
              {locale === "es"
                ? "o continúa con tu correo"
                : "or continue with email"}
            </span>
          </div>
        </div>
      </div>

      <ClientErrorAlert
        error={formError}
        onDismiss={() => setFormError(null)}
      />

      <form action={handleSubmitAction} className="space-y-5">
        <div>
          <label
            htmlFor="login-email"
            className="block text-xs font-semibold text-ink-muted mb-1.5"
          >
            {t.auth.emailLabel} <span className="text-rose-400">*</span>
          </label>
          <input
            id="login-email"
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

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold text-ink-muted"
            >
              {t.auth.passwordLabel} <span className="text-rose-400">*</span>
            </label>
            <Link
              href="/forgot-password"
              className="text-xs text-trust hover:text-ink transition"
            >
              {t.auth.forgotPasswordLink}
            </Link>
          </div>
          <input
            id="login-password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            placeholder={t.auth.passwordPlaceholder}
            className={`w-full px-4 py-2.5 rounded-xl bg-surface border text-white placeholder-ink-faint text-sm focus:outline-none focus:ring-1 transition ${
              fieldErrors.password
                ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                : "border-border focus:border-border-focus focus:ring-trust/30"
            }`}
          />
          {fieldErrors.password && (
            <span className="text-rose-400 text-xs mt-1 block">
              {fieldErrors.password}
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
            t.auth.signInBtn
          )}
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-border text-center text-xs text-ink-muted">
        {t.auth.noAccount}{" "}
        <Link
          href="/register"
          className="font-semibold text-trust hover:text-ink transition"
        >
          {t.auth.signUpBtn}
        </Link>
      </div>
    </div>
  );
}
