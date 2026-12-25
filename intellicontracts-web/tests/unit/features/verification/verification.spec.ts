import { describe, it, expect } from "bun:test";
import {
  mapPublicVerificationToData,
  mapUnmaskedContractToData,
} from "../../../../src/features/verification/domain/verification-mapper";
import {
  PublicContractResponse,
  UnmaskedContractResponse,
} from "../../../../src/features/contracts/services/contract-api";

describe("VerificationPortal Domain Logic & Mappers", () => {
  const sampleHash =
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

  const publicDto: PublicContractResponse = {
    id: "contract-uuid-1",
    title: "Cloud DevOps Architecture Agreement",
    status: "FULLY_SIGNED",
    canonicalHashSha256: sampleHash,
    expiresAtUtc: "2026-09-17T12:00:00Z",
    parties: [
      {
        role: "ISSUER_FREELANCER",
        emailMasked: "a***a@devvault.io",
      },
      {
        role: "RECIPIENT_CLIENT",
        emailMasked: "p***t@acmeglobal.com",
      },
    ],
  };

  it("must map public verification read model to masked zero-knowledge view", () => {
    const data = mapPublicVerificationToData(publicDto, sampleHash);

    expect(data.isUnmasked).toBe(false);
    expect(data.canonicalHashSha256).toBe(sampleHash);
    expect(data.title).toBe("Cloud DevOps Architecture Agreement");
    expect(data.canonicalPayload).toBeUndefined();
    expect(data.pdfDownloadUrl).toBeUndefined();
    expect(data.verificationStatus).toBe(
      "CRYPTOGRAPHICALLY CERTIFIED - UNTAMPERED",
    );
    expect(data.parties).toHaveLength(2);
    expect(data.parties[0]?.taxIdentifier).toBe("*** MASKED ***");
    expect(data.parties[0]?.email).toBe("a***a@devvault.io");
  });

  it("must set PENDING verification status when contract is not fully signed", () => {
    const draftDto: PublicContractResponse = {
      ...publicDto,
      status: "PENDING_SIGNATURES",
    };
    const data = mapPublicVerificationToData(draftDto, sampleHash);
    expect(data.verificationStatus).toBe("PENDING_CRYPTOGRAPHIC_SIGNATURES");
  });

  it("must transition to unmasked state with verified payload and PDF endpoint", () => {
    const unmaskedDto: UnmaskedContractResponse = {
      id: "contract-uuid-1",
      title: "Cloud DevOps Architecture Agreement",
      status: "FULLY_SIGNED",
      canonicalHashSha256: sampleHash,
      expiresAtUtc: "2026-09-17T12:00:00Z",
      canonicalPayload: {
        scope: "Confidential Kubernetes and Terraform deployment",
        totalBudget: 25000,
      },
      parties: [
        {
          id: "p1",
          role: "ISSUER_FREELANCER",
          legalName: "Freelancer Dev LLC",
          taxIdentifier: "US-EIN-12-3456789",
          email: "alex@devvault.io",
        },
      ],
      signatures: [
        {
          id: "sig1",
          partyId: "p1",
          signedAtUtc: "2026-09-10T12:05:00Z",
        },
      ],
      milestones: [
        {
          id: "m1",
          title: "Milestone 1",
          description: "Infrastructure as Code",
          amountCents: 2500000,
          currency: "USD",
          isAccepted: true,
        },
      ],
    };

    const data = mapUnmaskedContractToData(unmaskedDto, sampleHash);

    expect(data.isUnmasked).toBe(true);
    expect(data.canonicalHashSha256).toBe(sampleHash);
    expect(data.pdfDownloadUrl).toBe(
      "/api/v1/contracts/contract-uuid-1/ip-release",
    );
    expect(data.canonicalPayload).toHaveProperty("scope");
    expect(data.parties[0]?.taxIdentifier).toBe("US-EIN-12-3456789");
    expect(data.signatures).toHaveLength(1);
    expect(data.milestones).toHaveLength(1);
  });
});
