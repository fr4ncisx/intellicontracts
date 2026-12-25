import * as crypto from "node:crypto";
import {
  InsufficientEscrowFundsException,
  InvalidEscrowAmountException,
  InvalidEscrowStateException,
} from "../exceptions/escrow.exceptions";
import { EscrowTransaction } from "./escrow-transaction.entity";

export enum EscrowState {
  UNFUNDED = "UNFUNDED",
  HOLDING = "HOLDING",
  PARTIALLY_RELEASED = "PARTIALLY_RELEASED",
  SETTLED = "SETTLED",
  REFUNDED = "REFUNDED",
}

export class EscrowAccount {
  constructor(
    public readonly id: string,
    public readonly contractId: string,
    public readonly currency: string,
    public readonly totalRequiredCents: number,
    public heldCents: number,
    public releasedCents: number,
    public refundedCents: number,
    public status: EscrowState,
    public readonly transactions: EscrowTransaction[] = [],
  ) {}

  public deposit(amountCents: number, reference: string): EscrowTransaction {
    if (amountCents <= 0 || !Number.isInteger(amountCents)) {
      throw new InvalidEscrowAmountException(
        "Deposit amount must be a positive integer representing cents",
      );
    }

    if (
      this.status === EscrowState.SETTLED ||
      this.status === EscrowState.REFUNDED
    ) {
      throw new InvalidEscrowStateException(this.status, "DEPOSIT");
    }

    this.heldCents += amountCents;
    if (this.heldCents >= this.totalRequiredCents && this.releasedCents === 0) {
      this.status = EscrowState.HOLDING;
    } else if (this.releasedCents > 0 && this.heldCents > 0) {
      this.status = EscrowState.PARTIALLY_RELEASED;
    } else if (this.heldCents > 0) {
      this.status = EscrowState.HOLDING;
    }

    const tx = new EscrowTransaction(
      crypto.randomUUID(),
      this.id,
      "DEPOSIT",
      amountCents,
      this.currency,
      reference,
      new Date(),
    );

    this.transactions.push(tx);
    return tx;
  }

  public releaseMilestone(
    milestoneId: string,
    amountCents: number,
    clientSignature: string,
  ): EscrowTransaction {
    if (amountCents <= 0 || !Number.isInteger(amountCents)) {
      throw new InvalidEscrowAmountException(
        "Release amount must be a positive integer in cents",
      );
    }

    if (this.heldCents < amountCents) {
      throw new InsufficientEscrowFundsException(amountCents, this.heldCents);
    }

    if (
      this.status === EscrowState.UNFUNDED ||
      this.status === EscrowState.REFUNDED
    ) {
      throw new InvalidEscrowStateException(this.status, "RELEASE_MILESTONE");
    }

    this.heldCents -= amountCents;
    this.releasedCents += amountCents;

    if (this.heldCents === 0 && this.releasedCents >= this.totalRequiredCents) {
      this.status = EscrowState.SETTLED;
    } else {
      this.status = EscrowState.PARTIALLY_RELEASED;
    }

    const tx = new EscrowTransaction(
      crypto.randomUUID(),
      this.id,
      "RELEASE",
      amountCents,
      this.currency,
      `Milestone ${milestoneId} released via client signature: ${clientSignature.slice(0, 16)}...`,
      new Date(),
    );

    this.transactions.push(tx);
    return tx;
  }

  public refund(amountCents: number, reason: string): EscrowTransaction {
    if (amountCents <= 0 || !Number.isInteger(amountCents)) {
      throw new InvalidEscrowAmountException(
        "Refund amount must be a positive integer in cents",
      );
    }

    if (this.heldCents < amountCents) {
      throw new InsufficientEscrowFundsException(amountCents, this.heldCents);
    }

    this.heldCents -= amountCents;
    this.refundedCents += amountCents;

    if (this.heldCents === 0) {
      this.status = EscrowState.REFUNDED;
    }

    const tx = new EscrowTransaction(
      crypto.randomUUID(),
      this.id,
      "REFUND",
      amountCents,
      this.currency,
      reason,
      new Date(),
    );

    this.transactions.push(tx);
    return tx;
  }
}
