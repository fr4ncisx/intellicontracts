import { describe, it, expect } from 'bun:test';
import { EscrowAccount, EscrowState } from '../../../../src/modules/escrow/domain/entities/escrow-account.entity';
import {
  InsufficientEscrowFundsException,
  InvalidEscrowAmountException,
  InvalidEscrowStateException,
} from '../../../../src/modules/escrow/domain/exceptions/escrow.exceptions';

describe('EscrowAccount Domain Aggregate', () => {
  const createAccount = (totalCents = 100000) => {
    return new EscrowAccount(
      'escrow-acc-1',
      'contract-uuid-1',
      'USD',
      totalCents,
      0,
      0,
      0,
      EscrowState.UNFUNDED,
      [],
    );
  };

  it('must initialize in UNFUNDED state with zero balances', () => {
    const account = createAccount(50000);
    expect(account.status).toBe(EscrowState.UNFUNDED);
    expect(account.heldCents).toBe(0);
    expect(account.releasedCents).toBe(0);
    expect(account.transactions.length).toBe(0);
  });

  it('must transition to HOLDING upon valid deposit and record transaction', () => {
    const account = createAccount(50000);
    const tx = account.deposit(50000, 'Stripe-ch_123');

    expect(account.status).toBe(EscrowState.HOLDING);
    expect(account.heldCents).toBe(50000);
    expect(tx.type).toBe('DEPOSIT');
    expect(tx.amountCents).toBe(50000);
    expect(account.transactions.length).toBe(1);
  });

  it('must throw InvalidEscrowAmountException for non-positive or float deposits', () => {
    const account = createAccount(50000);
    expect(() => account.deposit(0, 'ref')).toThrow(InvalidEscrowAmountException);
    expect(() => account.deposit(-100, 'ref')).toThrow(InvalidEscrowAmountException);
    expect(() => account.deposit(100.5, 'ref')).toThrow(InvalidEscrowAmountException);
  });

  it('must release milestone deliverable and update balances to PARTIALLY_RELEASED', () => {
    const account = createAccount(100000);
    account.deposit(100000, 'Stripe-ch_full');

    const tx = account.releaseMilestone('m1', 40000, 'MEQCIA...');
    expect(account.status).toBe(EscrowState.PARTIALLY_RELEASED);
    expect(account.heldCents).toBe(60000);
    expect(account.releasedCents).toBe(40000);
    expect(tx.type).toBe('RELEASE');
    expect(account.transactions.length).toBe(2);
  });

  it('must transition to SETTLED when 100% of required funds have been released', () => {
    const account = createAccount(50000);
    account.deposit(50000, 'Stripe-ch_full');

    account.releaseMilestone('m1', 50000, 'MEQCIA...');
    expect(account.status).toBe(EscrowState.SETTLED);
    expect(account.heldCents).toBe(0);
    expect(account.releasedCents).toBe(50000);
  });

  it('must throw InsufficientEscrowFundsException when requesting more than held amount', () => {
    const account = createAccount(50000);
    account.deposit(20000, 'Partial deposit');

    expect(() => account.releaseMilestone('m1', 30000, 'MEQCIA...')).toThrow(
      InsufficientEscrowFundsException,
    );
  });

  it('must reject actions in settled or refunded states', () => {
    const account = createAccount(50000);
    account.deposit(50000, 'Stripe-ch_full');
    account.releaseMilestone('m1', 50000, 'MEQCIA...');

    expect(() => account.deposit(10000, 'late-deposit')).toThrow(InvalidEscrowStateException);
  });

  it('must handle partial and full refunds properly', () => {
    const account = createAccount(50000);
    account.deposit(50000, 'Stripe-ch_full');

    const tx = account.refund(50000, 'Mutual termination agreement');
    expect(account.status).toBe(EscrowState.REFUNDED);
    expect(account.heldCents).toBe(0);
    expect(account.refundedCents).toBe(50000);
    expect(tx.type).toBe('REFUND');
  });
});
