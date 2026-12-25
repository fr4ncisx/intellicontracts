import { describe, it, expect } from "bun:test";
import {
  RegisterSchema,
  LoginSchema,
  CreateContractSchema,
  SubmitClientSignatureSchema,
  DepositEscrowSchema,
} from "../src";

describe("Unified Schemas (Zod v4.6+)", () => {
  it("validates correct login credentials", () => {
    const result = LoginSchema.safeParse({
      email: "engineer@company.org",
      password: "SuperPassword123!",
    });
    expect(result.success).toBe(true);
  });

  it("fails login when email is invalid", () => {
    const result = LoginSchema.safeParse({
      email: "not-an-email",
      password: "pass",
    });
    expect(result.success).toBe(false);
  });

  it("validates register payload with password >= 8 chars and location fields", () => {
    const validIndividual = RegisterSchema.safeParse({
      email: "user@domain.com",
      password: "ValidPassword123!",
      fullName: "Jane Doe",
      accountType: "individual",
      country: "España",
      state: "Madrid",
      city: "Madrid",
      phone: "+34612345678",
      birthDate: "1990-05-15",
    });
    expect(validIndividual.success).toBe(true);

    const individualWithoutBirthDate = RegisterSchema.safeParse({
      email: "user@domain.com",
      password: "ValidPassword123!",
      fullName: "Jane Doe",
      accountType: "individual",
      country: "España",
      state: "Madrid",
      city: "Madrid",
      phone: "+34612345678",
    });
    expect(individualWithoutBirthDate.success).toBe(false);

    const validCompany = RegisterSchema.safeParse({
      email: "contact@techcorp.com",
      password: "ValidPassword123!",
      fullName: "Tech Corp Inc.",
      accountType: "company",
      companyName: "Tech Corp Inc.",
      taxId: "B12345678",
      legalRepresentative: "John Doe",
      country: "España",
      state: "Barcelona",
      city: "Barcelona",
      phone: "+34931234567",
    });
    expect(validCompany.success).toBe(true);

    const tooShort = RegisterSchema.safeParse({
      email: "user@domain.com",
      password: "123",
      fullName: "Jane Doe",
      country: "España",
      state: "Madrid",
      city: "Madrid",
      phone: "+34612345678",
      birthDate: "1990-05-15",
    });
    expect(tooShort.success).toBe(false);
  });

  it("validates contract creation structure", () => {
    const valid = CreateContractSchema.safeParse({
      title: "Core Architecture Refactor",
      category: "SOFTWARE_ARCHITECTURE",
      freelancerEmail: "dev@domain.com",
      freelancerName: "Dev Specialist",
      clientEmail: "client@agency.com",
      clientName: "Agency Ltd",
      clientTaxId: "US123456789",
      currency: "USD",
      terms: {
        ipOwnershipHoldback: true,
        scopeCreepProtection: true,
        feedbackTimeoutHours: 72,
      },
      milestones: [
        {
          title: "Milestone 1: Schemas",
          description: "Implement unified Zod v4 schemas",
          deliverableCriteria: "Tests green",
          amountCents: 150000,
          currency: "USD",
        },
      ],
    });
    expect(valid.success).toBe(true);
  });

  it("enforces 6-digit numeric PIN on signatures", () => {
    const validPin = SubmitClientSignatureSchema.safeParse({
      pin: "123456",
      publicKeyJwk: {
        kty: "EC",
        crv: "P-256",
        x: "abc",
        y: "def",
      },
      signatureBase64: "c2lnbmF0dXJl",
    });
    expect(validPin.success).toBe(true);

    const alphaPin = SubmitClientSignatureSchema.safeParse({
      pin: "12A456",
      publicKeyJwk: {
        kty: "EC",
        crv: "P-256",
        x: "abc",
        y: "def",
      },
      signatureBase64: "c2lnbmF0dXJl",
    });
    expect(alphaPin.success).toBe(false);
  });

  it("validates escrow deposit amounts strictly positive", () => {
    const valid = DepositEscrowSchema.safeParse({
      amountCents: 5000,
      reference: "stripe_pi_123",
    });
    expect(valid.success).toBe(true);

    const zero = DepositEscrowSchema.safeParse({
      amountCents: 0,
      reference: "stripe_pi_123",
    });
    expect(zero.success).toBe(false);
  });
});
