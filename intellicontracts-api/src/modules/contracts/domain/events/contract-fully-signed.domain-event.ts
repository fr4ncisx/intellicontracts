import { IDomainEvent } from "../common/aggregate-root.base";

export class ContractFullySignedDomainEvent implements IDomainEvent {
  public readonly occurredOnUtc: Date;
  public readonly eventName = "ContractFullySignedDomainEvent";

  constructor(
    public readonly contractId: string,
    public readonly signedAtUtc: Date,
  ) {
    this.occurredOnUtc = signedAtUtc;
  }
}
