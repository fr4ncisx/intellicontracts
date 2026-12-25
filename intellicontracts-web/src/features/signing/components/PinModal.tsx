"use client";

import React, { useEffect, useState } from "react";
import type { MouseEvent } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Clock, Lock, X } from "lucide-react";
import { useI18n } from "@/shared/i18n/i18n-context";

interface PinModalProps {
  readonly isOpen: boolean;
  readonly onSubmitPin: (pin: string) => Promise<void>;
  readonly onClose?: () => void;
  readonly onLockoutExpired?: () => void;
  readonly isSubmitting: boolean;
  readonly errorMessage?: string;
  readonly retryAfterSeconds?: number;
}

function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const PinModal: React.FC<Readonly<PinModalProps>> = ({
  isOpen,
  onSubmitPin,
  onClose,
  onLockoutExpired,
  isSubmitting,
  errorMessage,
  retryAfterSeconds,
}) => {
  const { t, locale } = useI18n();
  const isEs = locale === "es";
  const [pin, setPin] = useState("");
  const [mounted, setMounted] = useState(false);
  const [lockoutRemaining, setLockoutRemaining] = useState(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (typeof retryAfterSeconds === "number" && retryAfterSeconds > 0) {
      setLockoutRemaining(Math.ceil(retryAfterSeconds));
    } else {
      setLockoutRemaining(0);
    }
  }, [retryAfterSeconds]);

  useEffect(() => {
    if (lockoutRemaining <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setLockoutRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          onLockoutExpired?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [lockoutRemaining, onLockoutExpired]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && onClose) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) {
    return null;
  }

  const isLocked = lockoutRemaining > 0;
  const countdownText = formatCountdown(lockoutRemaining);

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && onClose) {
      onClose();
    }
  };

  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isLocked) return;
    const value = e.target.value.replace(/\D/g, "").slice(0, 6);
    setPin(value);
  };

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isLocked || pin.length !== 6) return;
    await onSubmitPin(pin);
  };

  const isSubmitDisabled = isLocked || pin.length !== 6 || isSubmitting;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
      onMouseDown={handleBackdropClick}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 backdrop-blur-md p-4"
    >
      <div className="relative w-full max-w-sm bg-surface rounded-2xl p-6 shadow-elevated border border-border text-ink animate-fade-in-up">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.cancel}
            className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}

        <div className="text-center mb-5">
          <div className="w-10 h-10 bg-surface-elevated border border-border text-ink-muted rounded-xl flex items-center justify-center mx-auto mb-3">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h3
            id="pin-modal-title"
            className="text-lg font-semibold text-ink tracking-tight"
          >
            {t.signing.unlockPinPrompt}
          </h3>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed">
            {t.signing.unlockPinSubtitle}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div>
            <label htmlFor="pin-input" className="sr-only">
              {t.signing.unlockPinPrompt}
            </label>
            <input
              id="pin-input"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={pin}
              onChange={handlePinChange}
              placeholder="••••••"
              disabled={isLocked || isSubmitting}
              autoFocus
              required
              className="w-full text-center tracking-[0.55em] text-xl font-semibold py-2.5 px-4 bg-canvas-subtle border border-border text-ink placeholder-ink-faint rounded-xl focus:ring-2 focus:ring-trust/30 focus:border-border-focus outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          {isLocked ? (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-center gap-2 rounded-lg bg-surface-elevated border border-border border-l-2 border-l-danger px-3 py-2 text-xs text-ink text-left"
            >
              <Clock
                className="w-3.5 h-3.5 text-rose-400 shrink-0"
                aria-hidden="true"
              />
              <span className="leading-snug tabular-nums">
                {isEs
                  ? `Acceso bloqueado. Podrás reintentar en ${countdownText}.`
                  : `Access locked. Try again in ${countdownText}.`}
              </span>
            </div>
          ) : errorMessage ? (
            <div
              role="alert"
              aria-live="assertive"
              className="flex items-center gap-2 rounded-lg bg-surface-elevated border border-border border-l-2 border-l-danger px-3 py-2 text-xs text-ink text-left"
            >
              <AlertCircle
                className="w-3.5 h-3.5 text-rose-400 shrink-0"
                aria-hidden="true"
              />
              <span className="leading-snug">{errorMessage}</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitDisabled}
            className={`w-full py-2.5 px-4 text-sm font-medium whitespace-nowrap rounded-xl transition-colors flex items-center justify-center gap-2 ${
              isSubmitDisabled
                ? "bg-surface-elevated text-ink-faint border border-border cursor-not-allowed"
                : "bg-primary hover:bg-primary-hover text-primary-ink cursor-pointer"
            }`}
          >
            {isLocked ? (
              <span className="tabular-nums">
                {isEs
                  ? `Reintentar en ${countdownText}`
                  : `Try again in ${countdownText}`}
              </span>
            ) : isSubmitting ? (
              <span>{t.signing.unlocking}</span>
            ) : (
              <span>{t.signing.unlockBtn}</span>
            )}
          </button>
        </form>
      </div>
    </div>,
    document.body,
  );
};
