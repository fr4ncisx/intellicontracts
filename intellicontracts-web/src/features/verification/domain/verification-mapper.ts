import {
  PublicContractResponse,
  UnmaskedContractResponse,
} from "../../contracts/services/contract-api";
import {
  PublicContractData,
  PublicParty,
} from "../components/VerificationPortal";

export function mapPublicVerificationToData(
  dto: PublicContractResponse,
  queryHash: string,
): PublicContractData {
  const hash = dto.canonicalHashSha256 || queryHash;
  const isFullySigned = dto.status.toUpperCase() === "FULLY_SIGNED";

  return {
    id: dto.id,
    canonicalHashSha256: hash,
    title: dto.title,
    category: "IT_SERVICE",
    status: dto.status,
    verificationStatus: isFullySigned
      ? "CRYPTOGRAPHICALLY CERTIFIED - UNTAMPERED"
      : "PENDING_CRYPTOGRAPHIC_SIGNATURES",
    createdAtUtc: new Date().toISOString(),
    expiresAtUtc: dto.expiresAtUtc,
    parties: dto.parties.map((p): PublicParty => ({
      role: p.role,
      legalName:
        p.role === "ISSUER_FREELANCER"
          ? "Freelancer (Masked)"
          : "Client (Masked)",
      taxIdentifier: "*** MASKED ***",
      email: p.emailMasked,
    })),
    signatures: [],
    isUnmasked: false,
  };
}

export function mapUnmaskedContractToData(
  dto: UnmaskedContractResponse,
  currentHash?: string,
): PublicContractData {
  const rawId = typeof dto.id === "string" ? dto.id : dto.id.value;
  const rawStatus =
    typeof dto.status === "string" ? dto.status : dto.status.value;
  const rawHash =
    typeof dto.canonicalHashSha256 === "string"
      ? dto.canonicalHashSha256
      : dto.canonicalHashSha256?.value || currentHash || "";

  const isFullySigned = rawStatus.toUpperCase() === "FULLY_SIGNED";

  return {
    id: rawId,
    canonicalHashSha256: rawHash,
    title: dto.title,
    category: dto.category || "IT_SERVICE",
    status: rawStatus,
    verificationStatus: isFullySigned
      ? "CRYPTOGRAPHICALLY CERTIFIED - UNTAMPERED"
      : "VERIFIED_ACTIVE",
    createdAtUtc: new Date().toISOString(),
    expiresAtUtc: dto.expiresAtUtc,
    parties: dto.parties.map((p): PublicParty => ({
      role: p.role,
      legalName: p.legalName || p.email,
      taxIdentifier: p.taxIdentifier || "VERIFIED",
      email: p.email,
    })),
    signatures: (dto.signatures || []).map((s) => ({
      partyId: s.partyId,
      signatureAlgorithm: "ECDSA_P256_SHA256",
      signedAtUtc: s.signedAtUtc,
    })),
    milestones: (dto.milestones || []).map((m) => ({
      id: m.id,
      title: m.title || m.description,
      deliverables: m.description,
      amountCents: m.amountCents,
      currency: m.currency,
    })),
    isUnmasked: true,
    canonicalPayload: dto.canonicalPayload,
    pdfDownloadUrl: `/api/v1/contracts/${rawId}/ip-release`,
  };
}
