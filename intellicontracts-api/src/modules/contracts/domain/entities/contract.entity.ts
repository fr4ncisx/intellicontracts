import * as crypto from "node:crypto";
import { AggregateRoot } from "../common/aggregate-root.base";
import {
  InvalidStateTransitionException,
  InvalidSignatureException,
  ContractExpiredException,
  InvalidContractStateException,
} from "../exceptions/contract.exceptions";
import { ContractId } from "../value-objects/contract-id.vo";
import { Sha256Hash } from "../value-objects/sha256-hash.vo";
import {
  ContractStatus,
  ContractState,
} from "../value-objects/contract-status.vo";
import { VerificationPin } from "../value-objects/verification-pin.vo";
import { ContractParty } from "./contract-party.entity";
import { ContractSignature } from "./contract-signature.entity";
import { ContractMilestone } from "./contract-milestone.entity";
import { ContractFullySignedDomainEvent } from "../events/contract-fully-signed.domain-event";
import { CanonicalContractPayload } from "../types/canonical-contract.types";

export class Contract extends AggregateRoot {
  constructor(
    public readonly id: ContractId,
    public readonly title: string,
    public status: ContractStatus,
    public readonly canonicalHashSha256: Sha256Hash,
    public readonly canonicalPayload: CanonicalContractPayload,
    public readonly verificationPin: VerificationPin,
    public readonly expiresAtUtc: Date,
    public readonly parties: ContractParty[],
    public readonly signatures: ContractSignature[],
    public readonly milestones: ContractMilestone[],
    public readonly parentContractId?: ContractId,
    public readonly issuerId: string = "00000000-0000-4000-8000-000000000000",
  ) {
    super();
  }

  public sign(
    partyId: string,
    signaturePayload: string,
    signedAtUtc: Date,
  ): void {
    if (this.status.value === ContractState.EXPIRED) {
      throw new ContractExpiredException(this.id.value);
    }

    const partyExists = this.parties.some((p) => p.id === partyId);
    if (!partyExists) {
      throw new InvalidSignatureException(
        `Party ${partyId} is not part of this contract.`,
      );
    }

    const alreadySigned = this.signatures.some((s) => s.partyId === partyId);
    if (alreadySigned) {
      throw new InvalidSignatureException(
        `Party ${partyId} has already signed this contract.`,
      );
    }

    const signature = new ContractSignature(
      crypto.randomUUID(),
      partyId,
      signaturePayload,
      signedAtUtc,
    );

    this.signatures.push(signature);

    const isFullySigned = this.signatures.length === this.parties.length;
    if (isFullySigned) {
      if (this.status.value === ContractState.DRAFT) {
        this.status = this.status.transitionTo(
          ContractState.PENDING_SIGNATURES,
        );
      }
      this.status = this.status.transitionTo(ContractState.FULLY_SIGNED);
      this.recordEvent(
        new ContractFullySignedDomainEvent(this.id.value, signedAtUtc),
      );
    } else if (this.status.value === ContractState.DRAFT) {
      this.status = this.status.transitionTo(ContractState.PENDING_SIGNATURES);
    } else if (this.status.value === ContractState.PENDING_SIGNATURES) {
      this.status = this.status.transitionTo(ContractState.PARTIALLY_SIGNED);
    }
  }

  public assertCanCreateAddendum(): void {
    if (this.status.value !== ContractState.FULLY_SIGNED) {
      throw new InvalidStateTransitionException(
        this.status.value,
        "ADDENDUM_CREATION_REQUIRES_FULLY_SIGNED",
      );
    }

    if (!this.canonicalHashSha256) {
      throw new InvalidContractStateException(
        "Parent contract is missing canonical SHA-256 digest",
      );
    }
  }

  public expire(): void {
    if (!this.status.isTerminal()) {
      this.status = this.status.transitionTo(ContractState.EXPIRED);
    }
  }

  public isExpired(): boolean {
    return new Date() > this.expiresAtUtc;
  }
}
