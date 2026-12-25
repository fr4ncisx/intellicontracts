export type EscrowTransactionType = "DEPOSIT" | "RELEASE" | "REFUND";

export class EscrowTransaction {
  constructor(
    public readonly id: string,
    public readonly escrowAccountId: string,
    public readonly type: EscrowTransactionType,
    public readonly amountCents: number,
    public readonly currency: string,
    public readonly reference: string,
    public readonly timestampUtc: Date,
  ) {}
}
