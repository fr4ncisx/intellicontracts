import { apiClient } from "@/shared/api/api-client";
import { AuthSessionSchema, AuthUserSchema } from "@intellicontracts/schemas";
import { getPublicApiUrl } from "@/shared/config/env";

const API_BASE = getPublicApiUrl();

export interface AuthUser {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly role?: string;
  readonly isProfileComplete?: boolean;
  readonly accountType?: "individual" | "company" | string | null;
  readonly country?: string | null;
  readonly state?: string | null;
  readonly city?: string | null;
  readonly phone?: string | null;
  readonly birthDate?: string | null;
  readonly companyName?: string | null;
  readonly taxId?: string | null;
  readonly legalRepresentative?: string | null;
  readonly isTwoFactorEnabled?: boolean;
  readonly createdAt?: string;
}

export interface AuthResponse {
  readonly accessToken: string;
  readonly user: AuthUser;
}

export interface LoginResult {
  readonly accessToken?: string;
  readonly user?: AuthUser;
  readonly requires2FA?: boolean;
  readonly challengeToken?: string;
}

export interface LoginCredentials {
  readonly email: string;
  readonly password: string;
}

export interface RegisterData {
  readonly email: string;
  readonly password: string;
  readonly fullName: string;
  readonly accountType?: "individual" | "company";
  readonly country?: string;
  readonly state?: string;
  readonly city?: string;
  readonly phone?: string;
  readonly birthDate?: string;
  readonly companyName?: string;
  readonly taxId?: string;
  readonly legalRepresentative?: string;
}

export async function loginUser(
  credentials: LoginCredentials,
): Promise<LoginResult> {
  const res = await apiClient(`${API_BASE}/api/v1/auth/login`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });

  const raw = await res.json();
  if (raw.requires2FA) {
    return {
      requires2FA: true,
      challengeToken: raw.challengeToken,
    };
  }

  const parsed = AuthSessionSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(
      "Invalid session payload structure returned by authentication server",
    );
  }
  return parsed.data;
}

export async function registerUser(data: RegisterData): Promise<AuthResponse> {
  const res = await apiClient(`${API_BASE}/api/v1/auth/register`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  const raw = await res.json();
  const parsed = AuthSessionSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(
      "Invalid registration session payload structure returned by server",
    );
  }
  return parsed.data;
}

export async function getAuthProfile(token?: string): Promise<AuthUser> {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await apiClient(`${API_BASE}/api/v1/auth/me`, {
    credentials: "include",
    headers,
  });

  const raw = await res.json();
  const parsed = AuthUserSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(
      "Invalid user profile payload structure returned by server",
    );
  }
  return parsed.data;
}

export interface CompleteProfileData {
  readonly accountType: "individual" | "company";
  readonly country: string;
  readonly state: string;
  readonly city: string;
  readonly phone: string;
  readonly birthDate?: string;
  readonly companyName?: string;
  readonly taxId?: string;
  readonly legalRepresentative?: string;
}

export async function completeUserProfile(
  data: CompleteProfileData,
): Promise<AuthUser> {
  const res = await apiClient(`${API_BASE}/api/v1/auth/profile`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  const raw = await res.json();
  const parsed = AuthUserSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error("Invalid updated profile structure returned by server");
  }
  return parsed.data;
}

export async function verifyTwoFactor(data: {
  readonly challengeToken: string;
  readonly code: string;
}): Promise<AuthResponse> {
  const res = await apiClient(`${API_BASE}/api/v1/auth/2fa/verify`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  const raw = await res.json();
  const parsed = AuthSessionSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error("Invalid session payload structure returned by server");
  }
  return parsed.data;
}

export async function forgotPassword(
  email: string,
): Promise<{ message: string }> {
  const res = await apiClient(`${API_BASE}/api/v1/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  return res.json();
}

export async function resetPassword(data: {
  readonly token: string;
  readonly newPassword: string;
}): Promise<{ message: string }> {
  const res = await apiClient(`${API_BASE}/api/v1/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function generateTwoFactor(): Promise<{
  readonly secret: string;
  readonly otpAuthUri: string;
  readonly qrCodeSvg: string;
}> {
  const res = await apiClient(`${API_BASE}/api/v1/auth/2fa/generate`, {
    method: "POST",
    credentials: "include",
  });
  return res.json();
}

export async function enableTwoFactor(
  secret: string,
  code: string,
): Promise<{ readonly message: string; readonly isTwoFactorEnabled: boolean }> {
  const res = await apiClient(`${API_BASE}/api/v1/auth/2fa/enable`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret, code }),
  });
  return res.json();
}

export async function disableTwoFactor(
  code: string,
): Promise<{ readonly message: string; readonly isTwoFactorEnabled: boolean }> {
  const res = await apiClient(`${API_BASE}/api/v1/auth/2fa/disable`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  return res.json();
}

export async function deleteAccount(): Promise<{ readonly message: string }> {
  const res = await apiClient(`${API_BASE}/api/v1/auth/account`, {
    method: "DELETE",
    credentials: "include",
  });
  return res.json();
}
