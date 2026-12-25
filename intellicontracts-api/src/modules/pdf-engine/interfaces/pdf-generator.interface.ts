export interface ContractPartyPdfData {
  readonly role: string;
  readonly legalName: string;
  readonly email: string;
  readonly taxIdentifier: string;
  readonly publicKeyJwk: Record<string, unknown>;
}

export interface ContractSignaturePdfData {
  readonly partyRole: string;
  readonly signatureBase64: string;
  readonly signedAtUtc: Date;
  readonly ipHash: string;
  readonly visualSignatureBase64?: string;
  readonly visualSignatureHash?: string;
}

export interface ContractPdfData {
  readonly id: string;
  readonly title: string;
  readonly category: string;
  readonly canonicalHashSha256: string;
  readonly canonicalPayload: Record<string, unknown>;
  readonly parties: readonly ContractPartyPdfData[];
  readonly signatures: readonly ContractSignaturePdfData[];
  readonly rfc3161Timestamp?: string;
  readonly verificationUrl: string;
}

export interface IpReleaseCertificatePdfData {
  readonly contractId: string;
  readonly contractTitle: string;
  readonly canonicalHashSha256: string;
  readonly issuerName: string;
  readonly issuerEmail: string;
  readonly clientName: string;
  readonly clientEmail: string;
  readonly totalValueFormatted: string;
  readonly releaseDateUtc: string;
  readonly milestones: ReadonlyArray<{
    readonly title: string;
    readonly amountFormatted: string;
    readonly acceptedAtUtc?: string;
  }>;
  readonly verificationUrl: string;
}

export interface IPdfGenerator {
  generateContractPdf(data: ContractPdfData): Promise<Buffer>;
  generateIpReleaseCertificatePdf(
    data: IpReleaseCertificatePdfData,
  ): Promise<Buffer>;
}
