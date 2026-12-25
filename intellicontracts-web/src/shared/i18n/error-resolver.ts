import type { Dictionary } from "./types";
import { ApiError, NetworkError } from "../api/api-client";

export type ClientErrorCategory =
  "auth" | "verification" | "security" | "network" | "validation";

export interface ClientErrorDetail {
  readonly title: string;
  readonly message: string;
  readonly suggestion?: string;
  readonly code: string;
  readonly category: ClientErrorCategory;
  readonly action?: {
    readonly label: string;
    readonly href?: string;
  };
}

function formatInvalidPinMessage(
  t: Dictionary,
  remainingAttempts?: number,
): string {
  if (typeof remainingAttempts !== "number") {
    return t.clientErrors.invalidPinMsg;
  }
  const isEs = t.common.save === "Guardar";
  if (isEs) {
    return remainingAttempts === 1
      ? "PIN incorrecto. Te queda 1 intento."
      : `PIN incorrecto. Te quedan ${remainingAttempts} intentos.`;
  }
  return remainingAttempts === 1
    ? "Incorrect PIN. 1 attempt remaining."
    : `Incorrect PIN. ${remainingAttempts} attempts remaining.`;
}

function formatRateLimitMessage(
  t: Dictionary,
  retryAfterSeconds?: number,
): string {
  if (typeof retryAfterSeconds !== "number" || retryAfterSeconds <= 0) {
    return t.clientErrors.rateLimitedMsg;
  }
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  const isEs = t.common.save === "Guardar";
  if (isEs) {
    return minutes === 1
      ? "Acceso bloqueado temporalmente. Intenta en 1 minuto."
      : `Acceso bloqueado temporalmente. Intenta en ${minutes} minutos.`;
  }
  return minutes === 1
    ? "Access temporarily locked. Try again in 1 minute."
    : `Access temporarily locked. Try again in ${minutes} minutes.`;
}

export function resolveClientError(
  error: unknown,
  t: Dictionary,
): ClientErrorDetail {
  if (!error) {
    return {
      title: t.clientErrors.genericErrorTitle,
      message: t.clientErrors.genericErrorMsg,
      code: "UNKNOWN",
      category: "validation",
    };
  }

  let code = "";
  let rawMsg = "";
  let status = 0;
  let remainingAttempts: number | undefined;
  let retryAfterSeconds: number | undefined;

  if (error instanceof ApiError) {
    code = error.code || "";
    status = error.status || 0;
    rawMsg = error.message || "";
    remainingAttempts = error.remainingAttempts;
    retryAfterSeconds = error.retryAfterSeconds;
  } else if (error instanceof NetworkError) {
    code = "NETWORK_ERROR";
    rawMsg = error.message || "";
  } else if (error instanceof Error) {
    rawMsg = error.message || "";
    if (error.name === "AbortError") {
      code = "NETWORK_ERROR";
    }
  } else if (typeof error === "string") {
    rawMsg = error;
  }

  const normalized = rawMsg.toLowerCase();

  if (
    code === "INVALID_CREDENTIALS" ||
    status === 401 ||
    normalized.includes("credenciales") ||
    normalized.includes("invalid email or password") ||
    normalized.includes("credentials")
  ) {
    if (
      normalized.includes("desactivada") ||
      normalized.includes("disabled") ||
      code === "ACCOUNT_DISABLED"
    ) {
      return {
        title: t.clientErrors.accountDisabledTitle,
        message: t.clientErrors.accountDisabledMsg,
        code: "ACCOUNT_DISABLED",
        category: "auth",
      };
    }

    if (normalized.includes("pin") || code === "INVALID_PIN") {
      return {
        title: t.clientErrors.invalidPinTitle,
        message: formatInvalidPinMessage(t, remainingAttempts),
        code: "INVALID_PIN",
        category: "verification",
      };
    }

    if (
      normalized.includes("2fa") ||
      normalized.includes("código") ||
      normalized.includes("authenticator") ||
      normalized.includes("digits") ||
      code === "TWO_FACTOR_INVALID"
    ) {
      return {
        title: t.clientErrors.twoFactorInvalidTitle,
        message: t.clientErrors.twoFactorInvalidMsg,
        code: "TWO_FACTOR_INVALID",
        category: "auth",
      };
    }

    return {
      title: t.clientErrors.invalidCredentialsTitle,
      message: t.clientErrors.invalidCredentialsMsg,
      code: "INVALID_CREDENTIALS",
      category: "auth",
      action: {
        label: t.clientErrors.invalidCredentialsAction,
        href: "/forgot-password",
      },
    };
  }

  if (
    code === "USER_ALREADY_EXISTS" ||
    status === 409 ||
    normalized.includes("already exists") ||
    normalized.includes("ya existe") ||
    normalized.includes("duplicate")
  ) {
    return {
      title: t.clientErrors.userAlreadyExistsTitle,
      message: t.clientErrors.userAlreadyExistsMsg,
      code: "USER_ALREADY_EXISTS",
      category: "auth",
      action: {
        label: t.clientErrors.userAlreadyExistsAction,
        href: "/login",
      },
    };
  }

  if (
    code === "ACCOUNT_DISABLED" ||
    normalized.includes("desactivada") ||
    normalized.includes("disabled")
  ) {
    return {
      title: t.clientErrors.accountDisabledTitle,
      message: t.clientErrors.accountDisabledMsg,
      code: "ACCOUNT_DISABLED",
      category: "auth",
    };
  }

  if (
    code === "CONTRACT_NOT_FOUND" ||
    code === "NOT_FOUND" ||
    status === 404 ||
    normalized.includes("not found") ||
    normalized.includes("no se encontró") ||
    normalized.includes("no existe")
  ) {
    return {
      title: t.clientErrors.contractNotFoundTitle,
      message: t.clientErrors.contractNotFoundMsg,
      suggestion: t.clientErrors.contractNotFoundAdvice,
      code: "CONTRACT_NOT_FOUND",
      category: "verification",
    };
  }

  if (
    code === "INVALID_HASH_LENGTH" ||
    normalized.includes("8 caracteres") ||
    normalized.includes("8 characters")
  ) {
    return {
      title: t.clientErrors.invalidHashLengthTitle,
      message: t.clientErrors.invalidHashLengthMsg,
      code: "INVALID_HASH_LENGTH",
      category: "verification",
    };
  }

  if (code === "INVALID_PIN" || normalized.includes("pin")) {
    return {
      title: t.clientErrors.invalidPinTitle,
      message: formatInvalidPinMessage(t, remainingAttempts),
      code: "INVALID_PIN",
      category: "verification",
    };
  }

  if (
    code === "RATE_LIMIT_EXCEEDED" ||
    status === 429 ||
    normalized.includes("rate limit") ||
    normalized.includes("demasiadas") ||
    normalized.includes("límite de peticiones") ||
    normalized.includes("temporarily locked")
  ) {
    return {
      title: t.clientErrors.rateLimitedTitle,
      message: formatRateLimitMessage(t, retryAfterSeconds),
      code: "RATE_LIMIT_EXCEEDED",
      category: "security",
    };
  }

  if (
    code === "SERVICE_UNAVAILABLE" ||
    status === 502 ||
    status === 503 ||
    status === 504
  ) {
    return {
      title: t.clientErrors.serviceUnavailableTitle,
      message: t.clientErrors.serviceUnavailableMsg,
      code: "SERVICE_UNAVAILABLE",
      category: "network",
    };
  }

  if (
    code === "NETWORK_ERROR" ||
    normalized.includes("network") ||
    normalized.includes("fetch") ||
    normalized.includes("abort") ||
    normalized.includes("timeout") ||
    normalized.includes("inalcanzable") ||
    normalized.includes("offline")
  ) {
    return {
      title: t.clientErrors.networkErrorTitle,
      message: t.clientErrors.networkErrorMsg,
      code: "NETWORK_ERROR",
      category: "network",
    };
  }

  if (
    code === "PASSWORDS_DO_NOT_MATCH" ||
    normalized.includes("coinciden") ||
    normalized.includes("match")
  ) {
    return {
      title: t.clientErrors.passwordsMismatchTitle,
      message: t.clientErrors.passwordsMismatchMsg,
      code: "PASSWORDS_DO_NOT_MATCH",
      category: "validation",
    };
  }

  if (
    code === "ADDENDUM_TITLE_REQUIRED" ||
    normalized.includes("addendum title")
  ) {
    return {
      title: t.clientErrors.addendumTitleRequiredTitle,
      message: t.clientErrors.addendumTitleRequiredMsg,
      code: "ADDENDUM_TITLE_REQUIRED",
      category: "validation",
    };
  }

  if (normalized.includes("correo") || normalized.includes("email")) {
    return {
      title: t.clientErrors.validationErrorTitle,
      message: t.clientErrors.invalidEmailMsg,
      code: "INVALID_EMAIL",
      category: "validation",
    };
  }

  if (normalized.includes("al menos 8") || normalized.includes("at least 8")) {
    return {
      title: t.clientErrors.validationErrorTitle,
      message: t.clientErrors.passwordRequirementsMsg,
      code: "PASSWORD_TOO_SHORT",
      category: "validation",
    };
  }

  if (
    normalized.includes("requerid") ||
    normalized.includes("obligatorio") ||
    normalized.includes("required")
  ) {
    return {
      title: t.clientErrors.validationErrorTitle,
      message: t.clientErrors.validationErrorMsg,
      code: "VALIDATION_ERROR",
      category: "validation",
    };
  }

  return {
    title: t.clientErrors.genericErrorTitle,
    message: rawMsg.length > 0 ? rawMsg : t.clientErrors.genericErrorMsg,
    code: code || "OPERATION_NOTICE",
    category: "validation",
  };
}
