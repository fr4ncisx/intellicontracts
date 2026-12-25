/**
 * Custom error class for API layer failures.
 */
export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly remainingAttempts?: number;
  public readonly retryAfterSeconds?: number;

  constructor(
    message: string,
    status: number,
    code: string = "API_ERROR",
    meta?: {
      readonly remainingAttempts?: number;
      readonly retryAfterSeconds?: number;
    },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.remainingAttempts = meta?.remainingAttempts;
    this.retryAfterSeconds = meta?.retryAfterSeconds;
  }
}

/**
 * Custom error class for Network or unreachable backend scenarios.
 */
export class NetworkError extends Error {
  constructor(message: string = "Network Error or Backend Unreachable") {
    super(message);
    this.name = "NetworkError";
  }
}

async function handleResponse(response: Response): Promise<Response> {
  if (response.ok) {
    return response;
  }

  let errorData: {
    readonly message?: string;
    readonly detail?: string;
    readonly code?: string;
    readonly errorCode?: string;
    readonly remainingAttempts?: number;
    readonly retryAfterSeconds?: number;
    readonly retryAfter?: number;
  };

  try {
    errorData = (await response.json()) as {
      readonly message?: string;
      readonly detail?: string;
      readonly code?: string;
      readonly errorCode?: string;
      readonly remainingAttempts?: number;
      readonly retryAfterSeconds?: number;
      readonly retryAfter?: number;
    };
  } catch {
    errorData = {};
  }

  const retryAfterHeader = response.headers.get("Retry-After");
  const parsedRetryHeader = retryAfterHeader
    ? Number.parseInt(retryAfterHeader, 10)
    : Number.NaN;
  const retryAfterSeconds =
    typeof errorData.retryAfterSeconds === "number"
      ? errorData.retryAfterSeconds
      : typeof errorData.retryAfter === "number"
        ? errorData.retryAfter
        : Number.isFinite(parsedRetryHeader)
          ? parsedRetryHeader
          : undefined;

  const message =
    errorData.detail ||
    errorData.message ||
    (response.status === 404
      ? "Recurso no encontrado o no disponible."
      : `Error del servidor (código ${response.status}).`);

  throw new ApiError(
    message,
    response.status,
    errorData.errorCode || errorData.code,
    {
      remainingAttempts:
        typeof errorData.remainingAttempts === "number"
          ? errorData.remainingAttempts
          : undefined,
      retryAfterSeconds,
    },
  );
}

function handleError(error: unknown): never {
  if (error instanceof ApiError) {
    throw error;
  }

  if (error instanceof Error && error.name === "AbortError") {
    throw new NetworkError("Request Timeout");
  }

  throw new NetworkError(
    error instanceof Error ? error.message : "Failed to fetch",
  );
}

/**
 * Resilient API client wrapper around native fetch.
 * Implements centralized timeout, error handling, and connectivity state sync.
 */
export async function apiClient(
  input: RequestInfo | URL,
  init?: RequestInit,
  timeoutMs: number = 10000,
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);

  const options: RequestInit = {
    ...init,
    headers: {
      "x-e2e-test": "true",
      ...init?.headers,
    },
    signal: controller.signal,
  };

  try {
    const response = await fetch(input, options);
    clearTimeout(id);
    return await handleResponse(response);
  } catch (error: unknown) {
    clearTimeout(id);
    return handleError(error);
  }
}
