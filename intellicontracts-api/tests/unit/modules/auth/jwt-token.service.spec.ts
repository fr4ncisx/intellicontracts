import { describe, it, expect, beforeEach } from 'bun:test';
import { UnauthorizedException } from '@nestjs/common';
import { JwtTokenService } from '../../../../src/modules/auth/infrastructure/jwt-token.service';

describe('JwtTokenService', () => {
  let service: JwtTokenService;

  beforeEach(() => {
    service = new JwtTokenService();
  });

  it('must generate and verify a valid JWT token payload', () => {
    const payload = {
      sub: 'user-uuid-1234',
      email: 'dev@intellicontracts.com',
      fullName: 'Architect Dev',
    };

    const token = service.generateToken(payload, 3600);
    const decoded = service.verifyToken(token);

    expect(decoded.sub).toBe(payload.sub);
    expect(decoded.email).toBe(payload.email);
    expect(decoded.fullName).toBe(payload.fullName);
    expect(typeof decoded.exp).toBe('number');
    expect(typeof decoded.iat).toBe('number');
  });

  it('must throw UnauthorizedException when signature is tampered', () => {
    const payload = {
      sub: 'user-uuid-1234',
      email: 'dev@intellicontracts.com',
      fullName: 'Architect Dev',
    };

    const token = service.generateToken(payload, 3600);
    const parts = token.split('.');
    const tamperedPayload = Buffer.from(JSON.stringify({ ...payload, sub: 'hacker-uuid' })).toString('base64url');
    const forgedToken = `${parts[0]}.${tamperedPayload}.${parts[2]}`;

    expect(() => service.verifyToken(forgedToken)).toThrow(UnauthorizedException);
  });

  it('must throw UnauthorizedException when token has expired', () => {
    const payload = {
      sub: 'user-uuid-1234',
      email: 'dev@intellicontracts.com',
      fullName: 'Architect Dev',
    };

    const expiredToken = service.generateToken(payload, -10);
    expect(() => service.verifyToken(expiredToken)).toThrow(UnauthorizedException);
  });

  it('must throw UnauthorizedException for malformed tokens', () => {
    expect(() => service.verifyToken('not-a-real-token')).toThrow(UnauthorizedException);
  });
});
