import { describe, it, expect, beforeEach } from "bun:test";
import { AuthController } from "../../../../src/modules/auth/presentation/controllers/auth.controller";
import type { PrismaService } from "../../../../src/shared/prisma/prisma.service";
import type { JwtTokenService } from "../../../../src/modules/auth/infrastructure/jwt-token.service";
import type { GoogleOAuthService } from "../../../../src/modules/auth/infrastructure/google-oauth.service";
import { TotpService } from "../../../../src/modules/auth/infrastructure/totp.service";
import type { NotificationsService } from "../../../../src/modules/notifications/notifications.service";
import type { PasswordHasherService } from "../../../../src/modules/auth/infrastructure/password-hasher.service";
import type { CommandBus } from "@nestjs/cqrs";
import type { Response } from "express";

interface MockUpdateArgs {
  readonly data: Record<string, unknown>;
}

describe("AuthController - Profile, Security & Account Management", () => {
  let controller: AuthController;
  let totpService: TotpService;
  let mockPrisma: {
    user: {
      findUnique: (args: unknown) => Promise<unknown>;
      findFirst: (args: unknown) => Promise<unknown>;
      update: (args: MockUpdateArgs) => Promise<unknown>;
    };
  };

  beforeEach(() => {
    totpService = new TotpService();
    mockPrisma = {
      user: {
        findUnique: async () => null,
        findFirst: async () => null,
        update: async () => null,
      },
    };

    controller = new AuthController(
      {} as CommandBus,
      mockPrisma as unknown as PrismaService,
      {
        generateToken: () => "mock-jwt-token",
        verifyToken: () => ({ sub: "usr-1", email: "test@example.com", fullName: "User", scope: "2fa_challenge" }),
      } as unknown as JwtTokenService,
      {} as GoogleOAuthService,
      totpService,
      {
        sendPasswordResetNotice: async () => true,
      } as unknown as NotificationsService,
      {
        hashPassword: async (pwd: string) => `hashed_${pwd}`,
      } as unknown as PasswordHasherService,
    );
  });

  it("should return false for isProfileComplete when country or phone are missing", async () => {
    mockPrisma.user.findUnique = async () => ({
      id: "usr-google-1",
      email: "google.user@example.com",
      fullName: "Google User",
      role: "USER",
      country: null,
      state: null,
      city: null,
      phone: null,
      birthDate: null,
      createdAt: new Date(),
    });

    const profile = await controller.getProfile({
      sub: "usr-google-1",
      email: "google.user@example.com",
      fullName: "Google User",
    });

    expect(profile.isProfileComplete).toBe(false);
    expect(profile.country).toBeNull();
  });

  it("should update profile and return isProfileComplete as true for individual", async () => {
    mockPrisma.user.update = async ({ data }: MockUpdateArgs) => ({
      id: "usr-google-1",
      email: "google.user@example.com",
      fullName: "Google User",
      role: "USER",
      createdAt: new Date(),
      ...data,
    });

    const updated = await controller.completeProfile(
      { sub: "usr-google-1", email: "google.user@example.com", fullName: "Google User" },
      {
        accountType: "individual",
        country: "Argentina",
        state: "Buenos Aires",
        city: "La Plata",
        phone: "+5491123456789",
        birthDate: "1990-01-01",
      },
    );

    expect(updated.isProfileComplete).toBe(true);
    expect(updated.country).toBe("Argentina");
    expect(updated.state).toBe("Buenos Aires");
    expect(updated.city).toBe("La Plata");
    expect(updated.phone).toBe("+5491123456789");
  });

  it("should soft delete account upon deleteAccount invocation", async () => {
    let capturedData: Record<string, unknown> = {};
    mockPrisma.user.update = async ({ data }: MockUpdateArgs) => {
      capturedData = data;
      return { id: "usr-1", ...data };
    };

    const mockRes = {
      clearCookie: () => {},
    } as unknown as Response;

    const res = await controller.deleteAccount(
      { sub: "usr-1", email: "test@example.com", fullName: "User" },
      mockRes,
    );

    expect(res.message).toBe("Account successfully deactivated");
    expect(capturedData.isDeleted).toBe(true);
    expect(capturedData.deletedAt).toBeDefined();
  });

  it("should generate 2FA secret and QR code SVG", async () => {
    const res = await controller.generateTwoFactor({
      sub: "usr-1",
      email: "test@example.com",
      fullName: "User",
    });

    expect(res.secret).toBeDefined();
    expect(res.otpAuthUri).toContain("otpauth://totp/");
    expect(res.qrCodeSvg).toContain("<svg");
  });

  it("should enable 2FA with valid code and secret", async () => {
    const secret = totpService.generateSecret();
    const validCode = totpService.generateTotp(secret);

    let capturedData: Record<string, unknown> = {};
    mockPrisma.user.update = async ({ data }: MockUpdateArgs) => {
      capturedData = data;
      return { id: "usr-1", ...data };
    };

    const res = await controller.enableTwoFactor(
      { sub: "usr-1", email: "test@example.com", fullName: "User" },
      { secret, code: validCode },
    );

    expect(res.isTwoFactorEnabled).toBe(true);
    expect(capturedData.isTwoFactorEnabled).toBe(true);
    expect(capturedData.twoFactorSecret).toBe(secret);
  });

  it("should reset password with valid token", async () => {
    let capturedData: Record<string, unknown> = {};
    mockPrisma.user.findFirst = async () => ({
      id: "usr-1",
      email: "test@example.com",
      isDeleted: false,
    });
    mockPrisma.user.update = async ({ data }: MockUpdateArgs) => {
      capturedData = data;
      return { id: "usr-1", ...data };
    };

    const res = await controller.resetPassword({
      token: "valid-reset-token-1234567890",
      newPassword: "NewSecretPassword123!",
    });

    expect(res.message).toContain("Password has been reset successfully");
    expect(capturedData.passwordHash).toBe("hashed_NewSecretPassword123!");
    expect(capturedData.passwordResetToken).toBeNull();
  });
});
