import { describe, it, expect, beforeEach } from "bun:test";
import { UnauthorizedException, ConflictException } from "@nestjs/common";
import {
  LoginUserCommand,
  LoginUserHandler,
} from "../../../../../src/modules/auth/application/commands/login-user.command";
import {
  RegisterUserCommand,
  RegisterUserHandler,
} from "../../../../../src/modules/auth/application/commands/register-user.command";
import { PasswordHasherService } from "../../../../../src/modules/auth/infrastructure/password-hasher.service";
import { JwtTokenService } from "../../../../../src/modules/auth/infrastructure/jwt-token.service";
import type { PrismaService } from "../../../../../src/shared/prisma/prisma.service";

describe("Login and Register CQRS Command Handlers", () => {
  let passwordHasher: PasswordHasherService;
  let jwtTokenService: JwtTokenService;

  beforeEach(() => {
    passwordHasher = new PasswordHasherService();
    jwtTokenService = new JwtTokenService();
  });

  describe("LoginUserHandler", () => {
    it("should authenticate valid user and return token", async () => {
      const plainPassword = "SuperPassword123!";
      const hashedPassword = await passwordHasher.hashPassword(plainPassword);

      const mockPrisma = {
        user: {
          findUnique: async () => ({
            id: "usr-1",
            email: "alice@devvault.io",
            fullName: "Alice Lead",
            passwordHash: hashedPassword,
            role: "USER",
            createdAt: new Date(),
          }),
        },
      } as unknown as PrismaService;

      const handler = new LoginUserHandler(
        mockPrisma,
        passwordHasher,
        jwtTokenService,
      );

      const result = await handler.execute(
        new LoginUserCommand("alice@devvault.io", plainPassword),
      );

      expect(result.accessToken).toBeDefined();
      expect(result.user?.email).toBe("alice@devvault.io");
    });

    it("should reject when user does not exist", async () => {
      const mockPrisma = {
        user: {
          findUnique: async () => null,
        },
      } as unknown as PrismaService;

      const handler = new LoginUserHandler(
        mockPrisma,
        passwordHasher,
        jwtTokenService,
      );

      await expect(
        handler.execute(new LoginUserCommand("ghost@devvault.io", "pass")),
      ).rejects.toThrow(UnauthorizedException);
    });

    it("should reject when password does not match", async () => {
      const hashedPassword = await passwordHasher.hashPassword("CorrectPassword1!");

      const mockPrisma = {
        user: {
          findUnique: async () => ({
            id: "usr-2",
            email: "bob@devvault.io",
            fullName: "Bob Dev",
            passwordHash: hashedPassword,
            createdAt: new Date(),
          }),
        },
      } as unknown as PrismaService;

      const handler = new LoginUserHandler(
        mockPrisma,
        passwordHasher,
        jwtTokenService,
      );

      await expect(
        handler.execute(new LoginUserCommand("bob@devvault.io", "WrongPassword!")),
      ).rejects.toThrow(UnauthorizedException);
    });

    it("should reject when account has been soft deleted", async () => {
      const plainPassword = "SuperPassword123!";
      const hashedPassword = await passwordHasher.hashPassword(plainPassword);

      const mockPrisma = {
        user: {
          findUnique: async () => ({
            id: "usr-deleted",
            email: "deleted@devvault.io",
            fullName: "Deleted User",
            passwordHash: hashedPassword,
            isDeleted: true,
            deletedAt: new Date(),
            createdAt: new Date(),
          }),
        },
      } as unknown as PrismaService;

      const handler = new LoginUserHandler(
        mockPrisma,
        passwordHasher,
        jwtTokenService,
      );

      await expect(
        handler.execute(new LoginUserCommand("deleted@devvault.io", plainPassword)),
      ).rejects.toThrow("Esta cuenta ha sido desactivada");
    });

    it("should return challengeToken when two-factor authentication is enabled", async () => {
      const plainPassword = "SuperPassword123!";
      const hashedPassword = await passwordHasher.hashPassword(plainPassword);

      const mockPrisma = {
        user: {
          findUnique: async () => ({
            id: "usr-2fa",
            email: "2fa@devvault.io",
            fullName: "2FA User",
            passwordHash: hashedPassword,
            isTwoFactorEnabled: true,
            twoFactorSecret: "JBSWY3DPEHPK3PXP",
            isDeleted: false,
            createdAt: new Date(),
          }),
        },
      } as unknown as PrismaService;

      const handler = new LoginUserHandler(
        mockPrisma,
        passwordHasher,
        jwtTokenService,
      );

      const result = await handler.execute(
        new LoginUserCommand("2fa@devvault.io", plainPassword),
      );

      expect(result.requires2FA).toBe(true);
      expect(result.challengeToken).toBeDefined();
      expect(result.accessToken).toBeUndefined();
    });
  });

  describe("RegisterUserHandler", () => {
    it("should register new user and return credentials", async () => {
      let createdData: unknown = null;

      const mockPrisma = {
        user: {
          findUnique: async () => null,
          create: async (args: { data: unknown }) => {
            createdData = args.data;
            return {
              id: "usr-new-123",
              email: "clara@devvault.io",
              fullName: "Clara Architect",
              role: "USER",
              createdAt: new Date(),
            };
          },
        },
      } as unknown as PrismaService;

      const handler = new RegisterUserHandler(
        mockPrisma,
        passwordHasher,
        jwtTokenService,
      );

      const result = await handler.execute(
        new RegisterUserCommand("clara@devvault.io", "StrongSecret123!", "Clara Architect"),
      );

      expect(result.accessToken).toBeDefined();
      expect(result.user?.email).toBe("clara@devvault.io");
      expect(createdData).toBeDefined();
    });

    it("should register individual user with location and birthDate", async () => {
      let createdPayload: Record<string, string | undefined> = {};

      const mockPrisma = {
        user: {
          findUnique: async () => null,
          create: async (args: { data: Record<string, string | undefined> }) => {
            createdPayload = args.data;
            return {
              id: "usr-ind-1",
              email: "diego@devvault.io",
              fullName: "Diego Developer",
              role: "USER",
              createdAt: new Date(),
            };
          },
        },
      } as unknown as PrismaService;

      const handler = new RegisterUserHandler(
        mockPrisma,
        passwordHasher,
        jwtTokenService,
      );

      const result = await handler.execute(
        new RegisterUserCommand(
          "diego@devvault.io",
          "StrongSecret123!",
          "Diego Developer",
          "individual",
          "Spain",
          "Madrid",
          "Madrid",
          "+34600112233",
          "1990-05-15",
          undefined,
          "12345678Z",
        ),
      );

      expect(result.accessToken).toBeDefined();
      expect(createdPayload.accountType).toBe("individual");
      expect(createdPayload.country).toBe("Spain");
      expect(createdPayload.state).toBe("Madrid");
      expect(createdPayload.city).toBe("Madrid");
      expect(createdPayload.phone).toBe("+34600112233");
      expect(createdPayload.birthDate).toBe("1990-05-15");
      expect(createdPayload.taxId).toBe("12345678Z");
    });

    it("should reject duplicate registration with ConflictException", async () => {
      const mockPrisma = {
        user: {
          findUnique: async () => ({
            id: "usr-existing",
            email: "existing@devvault.io",
          }),
        },
      } as unknown as PrismaService;

      const handler = new RegisterUserHandler(
        mockPrisma,
        passwordHasher,
        jwtTokenService,
      );

      await expect(
        handler.execute(
          new RegisterUserCommand("existing@devvault.io", "Secret123!", "Duplicate User"),
        ),
      ).rejects.toThrow(ConflictException);
    });
  });
});
