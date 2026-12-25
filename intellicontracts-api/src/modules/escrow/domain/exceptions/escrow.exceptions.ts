import { HttpException, HttpStatus } from "@nestjs/common";

export class EscrowNotFoundException extends HttpException {
  constructor(contractId: string) {
    super(
      `Escrow account for contract ${contractId} not found`,
      HttpStatus.NOT_FOUND,
    );
  }
}

export class InsufficientEscrowFundsException extends HttpException {
  constructor(requestedCents: number, availableCents: number) {
    super(
      `Insufficient escrow funds: requested ${requestedCents} cents, but only ${availableCents} cents are currently held in custody`,
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class InvalidEscrowStateException extends HttpException {
  constructor(currentState: string, attemptedAction: string) {
    super(
      `Cannot execute '${attemptedAction}' when escrow account is in state '${currentState}'`,
      HttpStatus.CONFLICT,
    );
  }
}

export class InvalidEscrowAmountException extends HttpException {
  constructor(message: string) {
    super(message, HttpStatus.UNPROCESSABLE_ENTITY);
  }
}
