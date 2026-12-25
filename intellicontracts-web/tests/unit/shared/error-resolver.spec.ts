import { describe, it, expect } from "bun:test";
import { resolveClientError } from "../../../src/shared/i18n/error-resolver";
import { es } from "../../../src/shared/i18n/locales/es";
import { en } from "../../../src/shared/i18n/locales/en";
import { ApiError, NetworkError } from "../../../src/shared/api/api-client";

describe("Client Error Resolver Engine & Language Parity", () => {
  it("must translate English backend error to Spanish when active locale is Spanish", () => {
    const rawEnglishError = new Error("Invalid email or password credentials");
    const result = resolveClientError(rawEnglishError, es);

    expect(result.code).toBe("INVALID_CREDENTIALS");
    expect(result.category).toBe("auth");
    expect(result.title).toBe(es.clientErrors.invalidCredentialsTitle);
    expect(result.message).toBe(es.clientErrors.invalidCredentialsMsg);
    expect(result.action?.href).toBe("/forgot-password");
  });

  it("must translate Spanish error to English when active locale is English", () => {
    const rawSpanishError = new Error("Esta cuenta ha sido desactivada");
    const result = resolveClientError(rawSpanishError, en);

    expect(result.code).toBe("ACCOUNT_DISABLED");
    expect(result.category).toBe("auth");
    expect(result.title).toBe(en.clientErrors.accountDisabledTitle);
    expect(result.message).toBe(en.clientErrors.accountDisabledMsg);
  });

  it("must translate duplicate user error in English to Spanish for Spanish users", () => {
    const conflictError = new ApiError(
      "A user with this email address already exists",
      409,
      "USER_ALREADY_EXISTS",
    );
    const result = resolveClientError(conflictError, es);

    expect(result.code).toBe("USER_ALREADY_EXISTS");
    expect(result.category).toBe("auth");
    expect(result.title).toBe(es.clientErrors.userAlreadyExistsTitle);
    expect(result.message).toBe(es.clientErrors.userAlreadyExistsMsg);
    expect(result.action?.href).toBe("/login");
  });

  it("must translate contract not found error with suggestion in active locale", () => {
    const notFoundError = new ApiError("Contract with ID abc not found", 404);
    const resultEn = resolveClientError(notFoundError, en);
    const resultEs = resolveClientError(notFoundError, es);

    expect(resultEn.code).toBe("CONTRACT_NOT_FOUND");
    expect(resultEn.category).toBe("verification");
    expect(resultEn.title).toBe(en.clientErrors.contractNotFoundTitle);
    expect(resultEn.suggestion).toBe(en.clientErrors.contractNotFoundAdvice);

    expect(resultEs.title).toBe(es.clientErrors.contractNotFoundTitle);
    expect(resultEs.suggestion).toBe(es.clientErrors.contractNotFoundAdvice);
  });

  it("must translate network errors and timeouts properly", () => {
    const netErr = new NetworkError("Failed to fetch");
    const result = resolveClientError(netErr, es);

    expect(result.code).toBe("NETWORK_ERROR");
    expect(result.category).toBe("network");
    expect(result.title).toBe(es.clientErrors.networkErrorTitle);
    expect(result.message).toBe(es.clientErrors.networkErrorMsg);
  });

  it("must resolve PIN errors with verification category", () => {
    const pinErr = new Error("The provided verification PIN is invalid");
    const result = resolveClientError(pinErr, en);

    expect(result.code).toBe("INVALID_PIN");
    expect(result.category).toBe("verification");
    expect(result.title).toBe(en.clientErrors.invalidPinTitle);
    expect(result.message).toBe(en.clientErrors.invalidPinMsg);
  });

  it("must distinguish upstream 502/503/504 service unavailability from client network errors", () => {
    const gatewayErr = new ApiError(
      "Unable to connect to upstream API",
      502,
      "SERVICE_UNAVAILABLE",
    );
    const resultEs = resolveClientError(gatewayErr, es);
    const resultEn = resolveClientError(gatewayErr, en);

    expect(resultEs.code).toBe("SERVICE_UNAVAILABLE");
    expect(resultEs.category).toBe("network");
    expect(resultEs.title).toBe(es.clientErrors.serviceUnavailableTitle);
    expect(resultEs.message).toBe(es.clientErrors.serviceUnavailableMsg);
    expect(resultEs.message).not.toContain("internet");
    expect(resultEn.title).toBe(en.clientErrors.serviceUnavailableTitle);
  });

  it("must format remaining PIN attempts and backend lockout duration without security jargon", () => {
    const pinErr = new ApiError("Invalid PIN", 401, "INVALID_PIN", {
      remainingAttempts: 2,
    });
    const pinEs = resolveClientError(pinErr, es);
    const pinEn = resolveClientError(pinErr, en);

    expect(pinEs.message).toBe("PIN incorrecto. Te quedan 2 intentos.");
    expect(pinEn.message).toBe("Incorrect PIN. 2 attempts remaining.");

    const lockErr = new ApiError(
      "Access temporarily locked.",
      429,
      "RATE_LIMIT_EXCEEDED",
      { retryAfterSeconds: 900 },
    );
    const lockEs = resolveClientError(lockErr, es);
    const lockEn = resolveClientError(lockErr, en);

    expect(lockEs.message).toBe(
      "Acceso bloqueado temporalmente. Intenta en 15 minutos.",
    );
    expect(lockEn.message).toBe(
      "Access temporarily locked. Try again in 15 minutes.",
    );
    expect(lockEs.message.toLowerCase()).not.toContain("fuerza bruta");
    expect(lockEn.message.toLowerCase()).not.toContain("brute");
  });
});
