import { describe, it, expect, beforeEach } from 'bun:test';
import { PasswordHasherService } from '../../../../src/modules/auth/infrastructure/password-hasher.service';

describe('PasswordHasherService', () => {
  let service: PasswordHasherService;

  beforeEach(() => {
    service = new PasswordHasherService();
  });

  it('must hash password and produce distinct salts for identical passwords', async () => {
    const password = 'SuperSecurePassword123!';
    const hash1 = await service.hashPassword(password);
    const hash2 = await service.hashPassword(password);

    expect(hash1).not.toBe(hash2);
    expect(hash1.includes(':')).toBe(true);
    expect(hash2.includes(':')).toBe(true);
  });

  it('must verify valid password correctly against combined hash', async () => {
    const password = 'CorrectPassword#456';
    const combinedHash = await service.hashPassword(password);

    const isValid = await service.verifyPassword(password, combinedHash);
    expect(isValid).toBe(true);
  });

  it('must reject incorrect password', async () => {
    const password = 'TargetPassword$789';
    const combinedHash = await service.hashPassword(password);

    const isValid = await service.verifyPassword('WrongPassword$000', combinedHash);
    expect(isValid).toBe(false);
  });

  it('must reject malformed hash strings gracefully', async () => {
    const isValid = await service.verifyPassword('AnyPassword', 'invalid-hash-without-delimiter');
    expect(isValid).toBe(false);
  });
});
