import { describe, it, expect } from "bun:test";
import { Contract } from "../../../../../../src/modules/contracts/domain/entities/contract.entity";
import { ContractId } from "../../../../../../src/modules/contracts/domain/value-objects/contract-id.vo";
import {
  ContractStatus,
  ContractState,
} from "../../../../../../src/modules/contracts/domain/value-objects/contract-status.vo";
import { Sha256Hash } from "../../../../../../src/modules/contracts/domain/value-objects/sha256-hash.vo";
import { VerificationPin } from "../../../../../../src/modules/contracts/domain/value-objects/verification-pin.vo";
import { ContractParty } from "../../../../../../src/modules/contracts/domain/entities/contract-party.entity";
import {
  ContractExpiredException,
  InvalidSignatureException,
  InvalidStateTransitionException,
} from "../../../../../../src/modules/contracts/domain/exceptions/contract.exceptions";

describe("Contract Entity Security Invariants", () => {
  const createTestContract = (options?: {
    status?: ContractState;
    expiresAt?: Date;
    signaturesCount?: number;
  }) => {
    const id = new ContractId("11111111-2222-4333-8444-555555555555");
    const status = new ContractStatus(options?.status ?? ContractState.DRAFT);
    const hash = new Sha256Hash(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
    const pin = new VerificationPin("123456");
    const expiresAt = options?.expiresAt ?? new Date(Date.now() + 86400000);

    const parties = [
      new ContractParty("p-issuer", "ISSUER", "issuer@test.com"),
      new ContractParty("p-client", "CLIENT", "client@test.com"),
    ];

    return new Contract(
      id,
      "Security Test Agreement",
      status,
      hash,
      { title: "Security Test Agreement" },
      pin,
      expiresAt,
      parties,
      [],
      [],
    );
  };

  it("should enforce sequential signing and transition to FULLY_SIGNED", () => {
    const contract = createTestContract();

    // First party signs
    contract.sign("p-issuer", "sig-payload-1", new Date());
    expect(contract.status.value).toBe(ContractState.PENDING_SIGNATURES);
    expect(contract.signatures).toHaveLength(1);

    // Second party signs
    contract.sign("p-client", "sig-payload-2", new Date());
    expect(contract.status.value).toBe(ContractState.FULLY_SIGNED);
    expect(contract.signatures).toHaveLength(2);

    // Check domain event emitted
    const events = contract.pullDomainEvents();
    expect(events.some((e) => e.eventName === "ContractFullySignedDomainEvent")).toBe(true);
  });

  it("should reject signature from non-participating party", () => {
    const contract = createTestContract();

    expect(() =>
      contract.sign("p-stranger", "payload", new Date()),
    ).toThrow(InvalidSignatureException);
  });

  it("should reject double signing by the same party", () => {
    const contract = createTestContract();

    contract.sign("p-issuer", "sig-1", new Date());

    expect(() =>
      contract.sign("p-issuer", "sig-duplicate", new Date()),
    ).toThrow(InvalidSignatureException);
  });

  it("should reject signing when contract is expired", () => {
    const contract = createTestContract({
      status: ContractState.EXPIRED,
    });

    expect(() =>
      contract.sign("p-issuer", "sig-payload", new Date()),
    ).toThrow(ContractExpiredException);
  });

  it("should only allow addendum creation on FULLY_SIGNED contracts", () => {
    const draftContract = createTestContract({
      status: ContractState.DRAFT,
    });

    expect(() => draftContract.assertCanCreateAddendum()).toThrow(
      InvalidStateTransitionException,
    );

    const signedContract = createTestContract({
      status: ContractState.FULLY_SIGNED,
    });

    expect(() => signedContract.assertCanCreateAddendum()).not.toThrow();
  });

  it("should transition to EXPIRED on expire()", () => {
    const contract = createTestContract();
    contract.expire();
    expect(contract.status.value).toBe(ContractState.EXPIRED);
  });
});
