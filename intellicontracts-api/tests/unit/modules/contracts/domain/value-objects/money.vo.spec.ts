import { describe, it, expect } from 'bun:test';
import { Money, InvalidMoneyAmountException, InvalidCurrencyCodeException } from '../../../../../../src/modules/contracts/domain/value-objects/money.vo';

describe('Money Value Object', () => {
  it('should successfully create valid Money instance with supported ISO-4217 currency', () => {
    const money = Money.create(1500.5, 'USD');
    expect(money.amount).toBe(1500.5);
    expect(money.currency).toBe('USD');
  });

  it('should normalize lowercase currency to uppercase', () => {
    const money = Money.create(200, 'eur');
    expect(money.currency).toBe('EUR');
  });

  it('should throw InvalidMoneyAmountException for negative amounts', () => {
    expect(() => Money.create(-10, 'USD')).toThrow(InvalidMoneyAmountException);
  });

  it('should throw InvalidMoneyAmountException for non-finite amounts (NaN, Infinity)', () => {
    expect(() => Money.create(Number.NaN, 'USD')).toThrow(InvalidMoneyAmountException);
    expect(() => Money.create(Number.POSITIVE_INFINITY, 'USD')).toThrow(InvalidMoneyAmountException);
  });

  it('should throw InvalidCurrencyCodeException for unsupported or non-ISO currencies (anti-pattern defense)', () => {
    expect(() => Money.create(100, 'ZZZ')).toThrow(InvalidCurrencyCodeException);
    expect(() => Money.create(100, 'ABC')).toThrow(InvalidCurrencyCodeException);
    expect(() => Money.create(100, '123')).toThrow(InvalidCurrencyCodeException);
    expect(() => Money.create(100, '')).toThrow(InvalidCurrencyCodeException);
  });

  it('should correctly evaluate equality', () => {
    const m1 = Money.create(100, 'USD');
    const m2 = Money.create(100, 'USD');
    const m3 = Money.create(100, 'EUR');
    expect(m1.equals(m2)).toBe(true);
    expect(m1.equals(m3)).toBe(false);
  });
});
