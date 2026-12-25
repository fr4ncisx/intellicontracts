import { Money } from "../value-objects/money.vo";

export class ContractMilestone {
  constructor(
    public readonly id: string,
    public readonly description: string,
    public readonly amount: Money,
  ) {}
}
