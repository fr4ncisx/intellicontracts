import { DomainException } from "./domain.exception";

export class ContractNotFoundException extends DomainException {
  constructor(id: string) {
    super(`Contract with ID ${id} not found`, "CONTRACT_NOT_FOUND");
  }
}

export class ContractExpiredException extends DomainException {
  constructor(id: string) {
    super(
      `Contract with ID ${id} is expired and cannot be modified`,
      "CONTRACT_EXPIRED",
    );
  }
}

export class InvalidPinException extends DomainException {
  constructor(public readonly remainingAttempts?: number) {
    super("The provided verification PIN is invalid", "INVALID_PIN");
  }
}

export class InvalidSignatureException extends DomainException {
  constructor(message = "The provided cryptographic signature is invalid") {
    super(message, "INVALID_SIGNATURE");
  }
}

export class InvalidStateTransitionException extends DomainException {
  constructor(fromState: string, toState: string) {
    super(
      `Cannot transition contract from ${fromState} to ${toState}`,
      "INVALID_STATE_TRANSITION",
    );
  }
}

export class RateLimitExceededException extends DomainException {
  constructor(
    message = "Rate limit exceeded for this operation",
    public readonly retryAfterSeconds?: number,
  ) {
    super(message, "RATE_LIMIT_EXCEEDED");
  }
}

export class InvalidContractStateException extends DomainException {
  constructor(
    message = "The contract is in an invalid state for this operation",
  ) {
    super(message, "INVALID_CONTRACT_STATE");
  }
}

export class MilestoneNotFoundException extends DomainException {
  constructor(milestoneId: string) {
    super(
      `Milestone ${milestoneId} not found on contract`,
      "MILESTONE_NOT_FOUND",
    );
  }
}
