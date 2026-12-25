import { describe, it, expect } from 'bun:test';
import { canonicalize } from '../../../../src/features/crypto/canonicalizer/rfc8785';

describe('Dual-Layer Visual Signature Binding', () => {
  const baseContract = {
    contractId: 'd6b9d67e-3c22-45e0-9512-1f7c5e3d7a8b',
    title: 'Senior DevOps Consulting',
    amount: 12000,
  };

  it('must deterministically bind visual signature hash into canonical payload', () => {
    const visualSignatureHash = '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08';
    const boundPayload = {
      ...baseContract,
      visualSignatureHash,
    };

    const canonicalString = canonicalize(boundPayload);
    expect(canonicalString).toContain('"visualSignatureHash":"9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"');
  });

  it('must produce different canonical outputs for different visual signatures', () => {
    const sig1 = { ...baseContract, visualSignatureHash: 'a'.repeat(64) };
    const sig2 = { ...baseContract, visualSignatureHash: 'b'.repeat(64) };

    expect(canonicalize(sig1)).not.toEqual(canonicalize(sig2));
  });
});
