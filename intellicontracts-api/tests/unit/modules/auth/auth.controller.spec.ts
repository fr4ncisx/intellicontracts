import { describe, it, expect, beforeEach } from 'bun:test';
import { AuthController } from '../../../../src/modules/auth/presentation/controllers/auth.controller';
import { CommandBus } from '@nestjs/cqrs';
import { PrismaService } from '../../../../src/shared/prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('AuthController', () => {
  let controller: AuthController;
  let mockCommandBus: CommandBus;
  let mockPrisma: {
    user: {
      findUnique: (...args: readonly unknown[]) => Promise<unknown>;
    };
  };

  beforeEach(() => {
    mockCommandBus = {
      execute: async () => ({
        accessToken: 'mock-token',
        user: {
          id: 'user-uuid-1',
          email: 'user@test.com',
          fullName: 'Test User',
          role: 'USER',
          createdAt: new Date().toISOString(),
        },
      }),
    } as unknown as CommandBus;

    mockPrisma = {
      user: {
        findUnique: async () => ({
          id: 'user-uuid-1',
          email: 'user@test.com',
          fullName: 'Test User',
          role: 'USER',
          createdAt: new Date(),
        }),
      },
    };

    const mockJwtTokenService = {
      generateToken: () => 'mock-token',
      verifyToken: () => ({ sub: 'user-uuid-1', email: 'user@test.com', fullName: 'Test User', role: 'USER' }),
    };

    const mockGoogleOAuthService = {
      getAuthorizationUrl: () => 'https://accounts.google.com/o/oauth2/v2/auth?mock',
      exchangeCodeForUser: async () => ({
        id: 'google-uid-1',
        email: 'user@test.com',
        fullName: 'Google User',
      }),
    };

    const mockTotpService = {} as unknown as import('../../../../src/modules/auth/infrastructure/totp.service').TotpService;
    const mockNotificationsService = {} as unknown as import('../../../../src/modules/notifications/notifications.service').NotificationsService;
    const mockPasswordHasher = {} as unknown as import('../../../../src/modules/auth/infrastructure/password-hasher.service').PasswordHasherService;

    controller = new AuthController(
      mockCommandBus,
      mockPrisma as unknown as PrismaService,
      mockJwtTokenService as unknown as import('../../../../src/modules/auth/infrastructure/jwt-token.service').JwtTokenService,
      mockGoogleOAuthService as unknown as import('../../../../src/modules/auth/infrastructure/google-oauth.service').GoogleOAuthService,
      mockTotpService,
      mockNotificationsService,
      mockPasswordHasher,
    );
  });

  it('must dispatch register command, set cookie, and return user profile', async () => {
    let setCookieName = '';
    let setCookieVal = '';
    const mockRes = {
      cookie: (name: string, val: string) => {
        setCookieName = name;
        setCookieVal = val;
      },
    } as unknown as import('express').Response;

    const result = await controller.register(
      {
        email: 'user@test.com',
        password: 'StrongPassword123!',
        fullName: 'Test User',
        accountType: 'individual',
        country: 'Spain',
        state: 'Madrid',
        city: 'Madrid',
        phone: '+34600112233',
      },
      mockRes,
    );

    expect(setCookieName).toBe('auth_token');
    expect(setCookieVal).toBe('mock-token');
    expect(result.user?.email).toBe('user@test.com');
  });

  it('must dispatch login command, set cookie, and return user profile', async () => {
    let setCookieName = '';
    let setCookieVal = '';
    const mockRes = {
      cookie: (name: string, val: string) => {
        setCookieName = name;
        setCookieVal = val;
      },
    } as unknown as import('express').Response;

    const result = await controller.login(
      {
        email: 'user@test.com',
        password: 'StrongPassword123!',
      },
      mockRes,
    );

    expect(setCookieName).toBe('auth_token');
    expect(setCookieVal).toBe('mock-token');
    expect(result.user?.id).toBe('user-uuid-1');
  });

  it('must return profile for authenticated user', async () => {
    const profile = await controller.getProfile({
      sub: 'user-uuid-1',
      email: 'user@test.com',
      fullName: 'Test User',
      role: 'USER',
    });

    expect(profile.id).toBe('user-uuid-1');
    expect(profile.email).toBe('user@test.com');
    expect(profile.role).toBe('USER');
  });

  it('must throw NotFoundException if user session is absent', async () => {
    await expect(controller.getProfile(undefined)).rejects.toThrow(NotFoundException);
  });

  it('must redirect to Google authorization URL', () => {
    let redirectUrl = '';
    const mockRes = {
      redirect: (url: string) => {
        redirectUrl = url;
      },
    } as unknown as import('express').Response;

    controller.googleAuth(mockRes);
    expect(redirectUrl).toContain('accounts.google.com');
  });

  it('must reject OAuth callback if state does not match cookie', async () => {
    const mockRes = {
      clearCookie: () => {},
      redirect: () => {},
    } as unknown as import('express').Response;

    const mockReq = {
      headers: {
        cookie: 'oauth_state=expected-state-value',
      },
    } as unknown as import('express').Request;

    await expect(
      controller.googleAuthRedirect('mock-code', 'wrong-state-value', mockRes, mockReq),
    ).rejects.toThrow();
  });
});
