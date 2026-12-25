import { describe, it, expect } from 'bun:test';
import { VerificationPin } from '../../../../../../src/modules/contracts/domain/value-objects/verification-pin.vo';
import * as crypto from 'node:crypto';

describe('VerificationPin Value Object', () => {
  it('should verify correct pin', () => {
    const rawPin = '123456';
    const hash = crypto.createHash('sha256').update(rawPin, 'utf8').digest('hex');
    const pinVO = new VerificationPin(hash);
    
    expect(pinVO.verify('123456')).toBe(true);
  });

  it('should return false for incorrect format', () => {
    const rawPin = '123456';
    const hash = crypto.createHash('sha256').update(rawPin, 'utf8').digest('hex');
    const pinVO = new VerificationPin(hash);
    
    expect(pinVO.verify('123')).toBe(false);
    expect(pinVO.verify('abcdef')).toBe(false);
  });

  it('should return false or throw InvalidPinException for incorrect pin', () => {
    const rawPin = '123456';
    const hash = crypto.createHash('sha256').update(rawPin, 'utf8').digest('hex');
    const pinVO = new VerificationPin(hash);
    
    expect(() => pinVO.verify('654321')).toThrow();
  });
});
