import { InvalidStateTransitionException } from "../exceptions/contract.exceptions";

export enum ContractState {
  DRAFT = "DRAFT",
  PENDING_SIGNATURES = "PENDING_SIGNATURES",
  PARTIALLY_SIGNED = "PARTIALLY_SIGNED",
  FULLY_SIGNED = "FULLY_SIGNED",
  EXPIRED = "EXPIRED",
}

export class ContractStatus {
  constructor(public readonly value: ContractState) {}

  static draft(): ContractStatus {
    return new ContractStatus(ContractState.DRAFT);
  }

  transitionTo(newState: ContractState): ContractStatus {
    const validTransitions: Record<ContractState, ContractState[]> = {
      [ContractState.DRAFT]: [
        ContractState.PENDING_SIGNATURES,
        ContractState.EXPIRED,
      ],
      [ContractState.PENDING_SIGNATURES]: [
        ContractState.PARTIALLY_SIGNED,
        ContractState.FULLY_SIGNED,
        ContractState.EXPIRED,
      ],
      [ContractState.PARTIALLY_SIGNED]: [
        ContractState.PARTIALLY_SIGNED,
        ContractState.FULLY_SIGNED,
        ContractState.EXPIRED,
      ],
      [ContractState.FULLY_SIGNED]: [],
      [ContractState.EXPIRED]: [],
    };

    const allowed = validTransitions[this.value];
    if (!allowed.includes(newState)) {
      throw new InvalidStateTransitionException(this.value, newState);
    }

    return new ContractStatus(newState);
  }

  equals(other: ContractStatus): boolean {
    return this.value === other.value;
  }

  isTerminal(): boolean {
    return (
      this.value === ContractState.FULLY_SIGNED ||
      this.value === ContractState.EXPIRED
    );
  }
}
