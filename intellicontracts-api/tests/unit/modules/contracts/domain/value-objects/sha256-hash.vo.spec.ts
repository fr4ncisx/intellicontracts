import { describe, it, expect } from 'bun:test';
import { Sha256Hash, InvalidSha256HashException } from '../../../../../../src/modules/contracts/domain/value-objects/sha256-hash.vo';

describe('Sha256Hash Value Object', () => {
  const validHash = 'a'.repeat(64);

  it('should accept valid 64-char hexadecimal string', () => {
    const hash = new Sha256Hash(validHash);
    expect(hash.value).toBe(validHash);
  });

  it('should reject non-64 length strings or non-hex characters', () => {
    expect(() => new Sha256Hash('a'.repeat(63))).toThrow(InvalidSha256HashException);
    expect(() => new Sha256Hash('a'.repeat(65))).toThrow(InvalidSha256HashException);
    expect(() => new Sha256Hash('z'.repeat(64))).toThrow(InvalidSha256HashException);
    expect(() => new Sha256Hash('')).toThrow(InvalidSha256HashException);
  });

  it('should compare equality case-insensitively', () => {
    const h1 = new Sha256Hash('A'.repeat(64));
    const h2 = new Sha256Hash('a'.repeat(64));
    expect(h1.equals(h2)).toBe(true);
  });
});
