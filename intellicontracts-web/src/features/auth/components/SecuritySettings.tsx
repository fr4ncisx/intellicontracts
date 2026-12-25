"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  AlertTriangle,
  Copy,
  Check,
  X,
} from "lucide-react";
import {
  generateTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
  deleteAccount,
  getAuthProfile,
} from "../services/auth-api";
import { useAuthStore } from "../stores/auth-store";
import { useI18n } from "@/shared/i18n/i18n-context";
import { LoadingSpinner } from "@/shared/components/LoadingSkeleton";
import { safeValidate } from "@/shared/utils/zod-helpers";
import { TwoFactorVerifySchema } from "@intellicontracts/schemas";
import { ClientErrorAlert } from "@/shared/components/ClientErrorAlert";

export function SecuritySettings() {
  const router = useRouter();
  const { t } = useI18n();
  const user = useAuthStore((s) => s.user);
  const setAuth = useAuthStore((s) => s.setAuth);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    readonly type: "success" | "error";
    readonly message: string;
  } | null>(null);

  const [showEnableModal, setShowEnableModal] = useState(false);
  const [qrData, setQrData] = useState<{
    readonly secret: string;
    readonly otpAuthUri: string;
    readonly qrCodeSvg: string;
  } | null>(null);
  const [enableCode, setEnableCode] = useState("");
  const [copiedSecret, setCopiedSecret] = useState(false);

  const [showDisableModal, setShowDisableModal] = useState(false);
  const [disableCode, setDisableCode] = useState("");

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState("");

  const handleStartEnable = async () => {
    setFeedback(null);
    try {
      const data = await generateTwoFactor();
      setQrData(data);
      setEnableCode("");
      setShowEnableModal(true);
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "No se pudo generar el secreto de autenticación en dos pasos.",
      });
    }
  };

  const handleConfirmEnable = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!qrData) return;

    const validation = safeValidate(TwoFactorVerifySchema, {
      code: enableCode.trim(),
    });
    if (!validation.success) {
      setFeedback({
        type: "error",
        message: validation.errors.code || "El código debe contener 6 dígitos.",
      });
      return;
    }

    startTransition(async () => {
      try {
        await enableTwoFactor(qrData.secret, validation.data.code);
        const updated = await getAuthProfile();
        setAuth(updated);
        setShowEnableModal(false);
        setQrData(null);
        setFeedback({
          type: "success",
          message: "Autenticación en dos pasos activada exitosamente.",
        });
      } catch (err) {
        setFeedback({
          type: "error",
          message:
            err instanceof Error
              ? err.message
              : "Código de verificación inválido.",
        });
      }
    });
  };

  const handleConfirmDisable = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const validation = safeValidate(TwoFactorVerifySchema, {
      code: disableCode.trim(),
    });
    if (!validation.success) {
      setFeedback({
        type: "error",
        message: validation.errors.code || "El código debe contener 6 dígitos.",
      });
      return;
    }

    startTransition(async () => {
      try {
        await disableTwoFactor(validation.data.code);
        const updated = await getAuthProfile();
        setAuth(updated);
        setShowDisableModal(false);
        setDisableCode("");
        setFeedback({
          type: "success",
          message: "Autenticación en dos pasos desactivada.",
        });
      } catch (err) {
        setFeedback({
          type: "error",
          message:
            err instanceof Error
              ? err.message
              : "Código de verificación inválido.",
        });
      }
    });
  };

  const handleConfirmDeleteAccount = () => {
    startTransition(async () => {
      try {
        await deleteAccount();
        clearAuth();
        router.push("/login");
      } catch (err) {
        setFeedback({
          type: "error",
          message:
            err instanceof Error
              ? err.message
              : "No se pudo desactivar la cuenta.",
        });
        setShowDeleteModal(false);
      }
    });
  };

  const handleCopySecret = async () => {
    if (!qrData?.secret) return;
    await navigator.clipboard.writeText(qrData.secret);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-ink-faint font-medium mb-1">
            <Link href="/contracts" className="hover:text-ink-muted transition">
              {t.nav.contracts}
            </Link>
            <span className="text-zinc-700">/</span>
            <span className="text-ink-muted">{t.titles.security}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight mt-2">
            {t.titles.security}
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Administra la verificación de dos factores (2FA), llaves
            criptográficas y ciclo de vida de la cuenta.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/settings/keys"
            className="px-4 py-2 bg-surface border border-border hover:bg-surface-elevated text-ink-muted text-xs font-semibold rounded-xl shadow-sm transition"
          >
            {t.keys.title}
          </Link>
        </div>
      </div>

      {feedback && feedback.type === "error" && (
        <ClientErrorAlert
          error={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {feedback && feedback.type === "success" && (
        <div
          role="alert"
          className="p-4 rounded-2xl text-sm font-medium border bg-surface-elevated text-ink border-border border-l-2 border-l-success flex items-center justify-between gap-3 mb-6"
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-lg text-ink-muted hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-border flex items-center justify-center shadow-sm shrink-0">
              {user?.isTwoFactorEnabled ? (
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
              ) : (
                <KeyRound className="w-6 h-6 text-ink-muted" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-bold text-white">
                  {t.auth.twoFactorTitle}
                </h2>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-surface-elevated text-ink border border-border">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      user?.isTwoFactorEnabled
                        ? "bg-emerald-400"
                        : "bg-ink-faint"
                    }`}
                    aria-hidden="true"
                  />
                  {user?.isTwoFactorEnabled ? "Activado" : "Desactivado"}
                </span>
              </div>
              <p className="text-xs text-ink-muted mt-1 max-w-xl leading-relaxed">
                Protege tu cuenta requiriendo un código de 6 dígitos generado
                por una aplicación como Google Authenticator o 1Password cada
                vez que inicies sesión.
              </p>
            </div>
          </div>

          <div>
            {user?.isTwoFactorEnabled ? (
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setDisableCode("");
                  setShowDisableModal(true);
                }}
                className="px-4 py-2.5 rounded-xl border border-border bg-surface hover:bg-surface-elevated text-ink text-xs font-semibold transition cursor-pointer"
              >
                {t.auth.disable2faTitle}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartEnable}
                className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                {t.auth.enable2faTitle}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border border-l-2 border-l-danger bg-surface p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-border flex items-center justify-center text-rose-400 shadow-sm shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-ink">
              {t.auth.deleteAccountTitle}
            </h2>
            <p className="text-xs text-ink-muted mt-1 leading-relaxed max-w-2xl">
              {t.auth.deleteAccountDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDeleteConfirmationText("");
              setShowDeleteModal(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-danger hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {t.auth.deleteAccountBtn}
          </button>
        </div>
      </div>

      {showEnableModal && qrData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md p-6 sm:p-8 rounded-2xl bg-surface bg-canvas border border-border shadow-sm text-ink relative space-y-6">
            <button
              type="button"
              onClick={() => setShowEnableModal(false)}
              className="absolute top-6 right-6 text-ink-muted hover:text-white transition"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h3 className="text-xl font-bold text-white tracking-tight">
                {t.auth.enable2faTitle}
              </h3>
              <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                {t.auth.enable2faDesc}
              </p>
            </div>

            <div className="flex justify-center p-4 bg-primary rounded-2xl w-fit mx-auto shadow-inner">
              <img
                src={`data:image/svg+xml;utf8,${encodeURIComponent(qrData.qrCodeSvg)}`}
                alt="2FA QR Code"
                className="w-44 h-44"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-ink-muted mb-1">
                Clave de Configuración Manual:
              </span>
              <div className="flex items-center gap-2 p-2.5 bg-surface border border-border rounded-xl">
                <code className="text-xs font-mono text-ink flex-1 truncate select-all">
                  {qrData.secret}
                </code>
                <button
                  type="button"
                  onClick={handleCopySecret}
                  className="p-1.5 rounded-lg hover:bg-surface-elevated text-ink-muted hover:text-white transition cursor-pointer"
                  title="Copiar clave"
                  aria-label="Copiar clave secreta"
                >
                  {copiedSecret ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <form onSubmit={handleConfirmEnable} className="space-y-4">
              <div>
                <label
                  htmlFor="enable-2fa-code"
                  className="block text-xs font-semibold text-ink-muted mb-1"
                >
                  {t.auth.twoFactorCodeLabel}
                </label>
                <input
                  id="enable-2fa-code"
                  type="text"
                  required
                  autoFocus
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder={t.auth.twoFactorCodePlaceholder}
                  value={enableCode}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setEnableCode(e.target.value)
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-surface border border-border text-white text-center font-mono tracking-widest text-lg focus:outline-none focus:border-border-focus transition"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowEnableModal(false)}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-border hover:bg-surface text-ink-muted text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending || enableCode.trim().length !== 6}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 text-primary-ink text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  {isPending ? <LoadingSpinner size="sm" /> : "Activar 2FA"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDisableModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md p-6 sm:p-8 rounded-2xl bg-surface bg-canvas border border-border shadow-sm text-ink relative space-y-6">
            <button
              type="button"
              onClick={() => setShowDisableModal(false)}
              className="absolute top-6 right-6 text-ink-muted hover:text-white transition"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center">
              <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-border flex items-center justify-center text-amber-400 mx-auto mb-3">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white tracking-tight">
                {t.auth.disable2faTitle}
              </h3>
              <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                {t.auth.disable2faDesc}
              </p>
            </div>

            <form onSubmit={handleConfirmDisable} className="space-y-4">
              <div>
                <label
                  htmlFor="disable-2fa-code"
                  className="block text-xs font-semibold text-ink-muted mb-1"
                >
                  {t.auth.twoFactorCodeLabel}
                </label>
                <input
                  id="disable-2fa-code"
                  type="text"
                  required
                  autoFocus
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder={t.auth.twoFactorCodePlaceholder}
                  value={disableCode}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setDisableCode(e.target.value)
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-surface border border-border text-white text-center font-mono tracking-widest text-lg focus:outline-none focus:border-rose-500 transition"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowDisableModal(false)}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-border hover:bg-surface text-ink-muted text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending || disableCode.trim().length !== 6}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  {isPending ? <LoadingSpinner size="sm" /> : "Desactivar 2FA"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md p-6 sm:p-8 rounded-2xl bg-surface bg-canvas border border-border shadow-sm text-ink relative space-y-6">
            <button
              type="button"
              onClick={() => setShowDeleteModal(false)}
              className="absolute top-6 right-6 text-ink-muted hover:text-white transition"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center">
              <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-border flex items-center justify-center text-rose-400 mx-auto mb-3">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white tracking-tight">
                {t.auth.deleteAccountTitle}
              </h3>
              <p className="text-xs text-ink-muted mt-2 leading-relaxed">
                {t.auth.deleteAccountConfirm}
              </p>
            </div>

            <div className="p-3.5 bg-surface-elevated border border-border border-l-2 border-l-danger rounded-xl text-xs text-ink-muted leading-relaxed">
              Esta acción revocará inmediatamente todas tus sesiones activas e
              inhabilitará el inicio de sesión. Tus contratos previamente
              firmados se conservarán inmutables por exigencia legal.
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="delete-confirm-input"
                  className="block text-xs font-semibold text-ink-muted mb-1"
                >
                  Escribe{" "}
                  <span className="font-mono text-ink font-bold">
                    DESACTIVAR
                  </span>{" "}
                  para confirmar:
                </label>
                <input
                  id="delete-confirm-input"
                  type="text"
                  required
                  autoFocus
                  placeholder="DESACTIVAR"
                  value={deleteConfirmationText}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setDeleteConfirmationText(e.target.value)
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-surface border border-border text-white font-mono text-sm focus:outline-none focus:border-rose-500 transition"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-border hover:bg-surface text-ink-muted text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteAccount}
                  disabled={
                    isPending || deleteConfirmationText !== "DESACTIVAR"
                  }
                  className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  {isPending ? (
                    <LoadingSpinner size="sm" />
                  ) : (
                    t.auth.deleteAccountBtn
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
