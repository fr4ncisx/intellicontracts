export class ContractSignature {
  constructor(
    public readonly id: string,
    public readonly partyId: string,
    public readonly signaturePayload: string,
    public readonly signedAtUtc: Date,
  ) {}
}
