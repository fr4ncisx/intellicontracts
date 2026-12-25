import { apiClient } from "@/shared/api/api-client";
import { getPublicApiUrl } from "@/shared/config/env";

const API_BASE = getPublicApiUrl();

export interface MilestoneItem {
  readonly id: string;
  readonly title?: string;
  readonly description: string;
  readonly amountCents: number;
  readonly currency: string;
  readonly isAccepted?: boolean;
  readonly acceptedAtUtc?: string;
}

export interface ContractPartyInfo {
  readonly id: string;
  readonly role: string;
  readonly email: string;
  readonly legalName?: string;
  readonly taxIdentifier?: string;
}

export interface ContractSignatureInfo {
  readonly id: string;
  readonly partyId: string;
  readonly signedAtUtc: string;
  readonly signaturePayload?: string;
}

export interface ContractDetail {
  readonly id: { readonly value: string } | string;
  readonly title: string;
  readonly status: { readonly value: string } | string;
  readonly canonicalHashSha256?: { readonly value: string } | string;
  readonly canonicalPayload?: { readonly [key: string]: unknown };
  readonly createdAtUtc?: string;
  readonly expiresAtUtc: string;
  readonly parties: readonly ContractPartyInfo[];
  readonly signatures: readonly ContractSignatureInfo[];
  readonly milestones: readonly MilestoneItem[];
  readonly parentContractId?: { readonly value: string } | string;
}

export interface ContractMilestoneInput {
  readonly title: string;
  readonly description: string;
  readonly deliverableCriteria: string;
  readonly amountCents: number;
  readonly currency: string;
}

export interface CreateContractPayload {
  readonly title: string;
  readonly category: string;
  readonly freelancerEmail: string;
  readonly freelancerName: string;
  readonly clientEmail: string;
  readonly clientName: string;
  readonly clientTaxId: string;
  readonly currency: string;
  readonly terms: {
    readonly ipOwnershipHoldback: boolean;
    readonly scopeCreepProtection: boolean;
    readonly feedbackTimeoutHours: number;
    readonly visualSignatureHash?: string;
  };
  readonly milestones: readonly ContractMilestoneInput[];
}

export interface PublishContractPayload {
  readonly freelancerPublicKeyJwk: { readonly [key: string]: unknown };
  readonly signatureBase64: string;
  readonly expiresAtUtc: string;
  readonly clientSignBaseUrl?: string;
  readonly visualSignatureBase64?: string;
  readonly visualSignatureHash?: string;
}

export interface CreateAddendumPayload {
  readonly title: string;
  readonly scopeDescription: string;
  readonly additionalBudget: number;
  readonly currency: string;
  readonly verificationPin: string;
  readonly milestones?: readonly {
    readonly description: string;
    readonly amountCents: number;
    readonly currency: string;
  }[];
}

export interface PublishContractResponse {
  readonly success: boolean;
  readonly message: string;
}

export interface PublicContractResponse {
  readonly id: string;
  readonly title: string;
  readonly status: string;
  readonly canonicalHashSha256?: string;
  readonly expiresAtUtc: string;
  readonly parties: readonly {
    readonly role: string;
    readonly emailMasked: string;
  }[];
}

export interface UnmaskedContractResponse {
  readonly id: { readonly value: string } | string;
  readonly title: string;
  readonly category?: string;
  readonly status: { readonly value: string } | string;
  readonly expiresAtUtc: string;
  readonly canonicalHashSha256?: { readonly value: string } | string;
  readonly canonicalPayload: Record<string, unknown>;
  readonly parties: readonly ContractPartyInfo[];
  readonly signatures?: readonly ContractSignatureInfo[];
  readonly milestones?: readonly MilestoneItem[];
}

export interface SubmitClientSignaturePayload {
  readonly pin: string;
  readonly publicKeyJwk: JsonWebKey;
  readonly signatureBase64: string;
}

function getAuthHeaders(): { readonly [key: string]: string } {
  return {};
}

export async function createContract(
  payload: CreateContractPayload,
): Promise<ContractDetail> {
  const res = await apiClient(`${API_BASE}/api/v1/contracts`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to create contract: ${errText}`);
  }
  const data: ContractDetail = await res.json();
  return data;
}

export async function listContracts(
  status?: string,
): Promise<ContractDetail[]> {
  const url = status
    ? `${API_BASE}/api/v1/contracts?status=${encodeURIComponent(status)}`
    : `${API_BASE}/api/v1/contracts`;
  const res = await apiClient(url, {
    cache: "no-store",
    credentials: "include",
    headers: { ...getAuthHeaders() },
  });
  if (!res.ok) {
    throw new Error("Failed to fetch contracts list.");
  }
  const data: ContractDetail[] = await res.json();
  return data;
}

export async function getContractById(id: string): Promise<ContractDetail> {
  const res = await apiClient(
    `${API_BASE}/api/v1/contracts/${encodeURIComponent(id)}`,
    {
      cache: "no-store",
      credentials: "include",
      headers: { ...getAuthHeaders() },
    },
  );
  if (!res.ok) {
    throw new Error("Failed to fetch contract details.");
  }
  const data: ContractDetail = await res.json();
  return data;
}

export async function publishContract(
  id: string,
  payload: PublishContractPayload,
): Promise<PublishContractResponse> {
  const res = await apiClient(
    `${API_BASE}/api/v1/contracts/${encodeURIComponent(id)}/publish`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify(payload),
    },
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to publish contract: ${errText}`);
  }
  const data: PublishContractResponse = await res.json();
  return data;
}

export async function signOffMilestone(
  contractId: string,
  milestoneId: string,
  clientSignatureBase64: string,
): Promise<ContractDetail> {
  const res = await apiClient(
    `${API_BASE}/api/v1/contracts/${encodeURIComponent(contractId)}/milestones/${encodeURIComponent(milestoneId)}/signoff`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ clientSignatureBase64 }),
    },
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to sign off milestone: ${errText}`);
  }
  const data: ContractDetail = await res.json();
  return data;
}

export async function createAddendum(
  parentId: string,
  payload: CreateAddendumPayload,
): Promise<ContractDetail> {
  const res = await apiClient(
    `${API_BASE}/api/v1/contracts/${encodeURIComponent(parentId)}/addendums`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify(payload),
    },
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to create addendum: ${errText}`);
  }
  const data: ContractDetail = await res.json();
  return data;
}

export async function listAddendums(
  parentId: string,
): Promise<ContractDetail[]> {
  const res = await apiClient(
    `${API_BASE}/api/v1/contracts/${encodeURIComponent(parentId)}/addendums`,
    {
      cache: "no-store",
      credentials: "include",
      headers: { ...getAuthHeaders() },
    },
  );
  if (!res.ok) {
    throw new Error("Failed to fetch addendums.");
  }
  const data: ContractDetail[] = await res.json();
  return data;
}

export interface EscrowTransactionSummary {
  readonly id: string;
  readonly type: "DEPOSIT" | "RELEASE" | "REFUND";
  readonly amountCents: number;
  readonly currency: string;
  readonly reference: string;
  readonly timestampUtc: string;
}

export interface EscrowSummary {
  readonly id: string;
  readonly contractId: string;
  readonly currency: string;
  readonly totalRequiredCents: number;
  readonly heldCents: number;
  readonly releasedCents: number;
  readonly refundedCents: number;
  readonly status: string;
  readonly transactions: readonly EscrowTransactionSummary[];
}

export async function getEscrowSummary(
  contractId: string,
): Promise<EscrowSummary> {
  const res = await apiClient(
    `${API_BASE}/api/v1/contracts/${encodeURIComponent(contractId)}/escrow`,
    {
      cache: "no-store",
      credentials: "include",
      headers: { ...getAuthHeaders() },
    },
  );
  if (!res.ok) {
    throw new Error("Failed to fetch escrow summary.");
  }
  const data: EscrowSummary = await res.json();
  return data;
}

export async function depositEscrow(
  contractId: string,
  amountCents: number,
  reference: string,
): Promise<EscrowSummary> {
  const res = await apiClient(
    `${API_BASE}/api/v1/contracts/${encodeURIComponent(contractId)}/escrow/deposit`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ amountCents, reference }),
    },
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to deposit into escrow: ${errText}`);
  }
  const data: EscrowSummary = await res.json();
  return data;
}

export async function releaseMilestoneEscrow(
  contractId: string,
  milestoneId: string,
  amountCents: number,
  clientSignature: string,
): Promise<EscrowSummary> {
  const res = await apiClient(
    `${API_BASE}/api/v1/contracts/${encodeURIComponent(contractId)}/escrow/milestones/${encodeURIComponent(milestoneId)}/release`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ amountCents, clientSignature }),
    },
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to release milestone escrow: ${errText}`);
  }
  const data: EscrowSummary = await res.json();
  return data;
}

export interface IpReleaseCertificateResponse {
  readonly contractId: string;
  readonly downloadUrl: string;
  readonly sha256?: string;
  readonly expiresInSeconds?: number;
}

export async function generateIpReleaseCertificate(
  contractId: string,
): Promise<IpReleaseCertificateResponse> {
  const res = await apiClient(
    `${API_BASE}/api/v1/contracts/${encodeURIComponent(contractId)}/ip-release`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
    },
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to generate IP release certificate: ${errText}`);
  }
  const data: IpReleaseCertificateResponse = await res.json();
  return data;
}

export async function getIpReleaseCertificate(
  contractId: string,
): Promise<IpReleaseCertificateResponse> {
  const res = await apiClient(
    `${API_BASE}/api/v1/contracts/${encodeURIComponent(contractId)}/ip-release`,
    {
      credentials: "include",
      headers: {
        ...getAuthHeaders(),
      },
    },
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to fetch IP release certificate: ${errText}`);
  }
  const data: IpReleaseCertificateResponse = await res.json();
  return data;
}

export async function getPublicContract(
  idOrHash: string,
): Promise<PublicContractResponse> {
  const res = await apiClient(
    `${API_BASE}/api/v1/public/contracts/${encodeURIComponent(idOrHash)}`,
    {
      cache: "no-store",
      credentials: "include",
      headers: { ...getAuthHeaders() },
    },
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      (err as { readonly message?: string }).message ||
        "Failed to retrieve public contract verification.",
    );
  }
  return res.json();
}

export async function unlockPublicContract(
  idOrHash: string,
  pin: string,
): Promise<UnmaskedContractResponse> {
  const res = await apiClient(
    `${API_BASE}/api/v1/public/contracts/${encodeURIComponent(idOrHash)}/unlock`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ pin }),
    },
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      (err as { readonly message?: string }).message ||
        "Invalid 6-digit verification PIN or rate limit reached.",
    );
  }
  return res.json();
}

export async function submitClientSignature(
  contractId: string,
  payload: SubmitClientSignaturePayload,
): Promise<{ readonly success: boolean; readonly message: string }> {
  const res = await apiClient(
    `${API_BASE}/api/v1/contracts/signing/${encodeURIComponent(contractId)}/submit`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify(payload),
    },
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      (err as { readonly message?: string }).message ||
        "Signature verification failed on the server.",
    );
  }
  return res.json();
}
