import { Injectable } from "@nestjs/common";
import {
  Contract as PrismaContract,
  ContractParty as PrismaContractParty,
  ContractSignature as PrismaContractSignature,
  ContractMilestone as PrismaContractMilestone,
} from "@prisma/client";
import { Contract } from "../../domain/entities/contract.entity";
import { ContractId } from "../../domain/value-objects/contract-id.vo";
import {
  ContractStatus,
  ContractState,
} from "../../domain/value-objects/contract-status.vo";
import { Sha256Hash } from "../../domain/value-objects/sha256-hash.vo";
import { VerificationPin } from "../../domain/value-objects/verification-pin.vo";
import { ContractParty } from "../../domain/entities/contract-party.entity";
import { ContractSignature } from "../../domain/entities/contract-signature.entity";
import { ContractMilestone } from "../../domain/entities/contract-milestone.entity";
import { Money } from "../../domain/value-objects/money.vo";
import { CanonicalContractPayload } from "../../domain/types/canonical-contract.types";

export type PrismaContractWithRelations = PrismaContract & {
  parties?: PrismaContractParty[];
  signatures?: PrismaContractSignature[];
  milestones?: PrismaContractMilestone[];
};

export interface ContractPersistenceModel {
  readonly id: string;
  readonly issuerId: string;
  readonly title: string;
  readonly status: ContractState;
  readonly canonicalHashSha256?: string;
  readonly canonicalPayload: CanonicalContractPayload;
  readonly verificationPinHash: string;
  readonly expiresAtUtc: Date;
  readonly parentContractId?: string;
}

@Injectable()
export class ContractMapper {
  toDomain(prismaContract: PrismaContractWithRelations): Contract {
    const status = new ContractStatus(prismaContract.status as ContractState);
    const id = new ContractId(prismaContract.id);
    const hash = prismaContract.canonicalHashSha256
      ? new Sha256Hash(prismaContract.canonicalHashSha256)
      : undefined;
    const pin = VerificationPin.fromHash(prismaContract.verificationPinHash);
    const parentId = prismaContract.parentContractId
      ? new ContractId(prismaContract.parentContractId)
      : undefined;

    const parties = (prismaContract.parties || []).map(
      (p) => new ContractParty(p.id, p.role, p.email),
    );

    const signatures = (prismaContract.signatures || []).map(
      (s) =>
        new ContractSignature(
          s.id,
          s.partyId,
          s.signatureBase64,
          s.signedAtUtc,
        ),
    );

    const milestones = (prismaContract.milestones || []).map(
      (m) =>
        new ContractMilestone(
          m.id,
          m.description,
          new Money(Number(m.amountCents) / 100, m.currency),
        ),
    );

    return new Contract(
      id,
      prismaContract.title,
      status,
      hash as Sha256Hash,
      prismaContract.canonicalPayload as CanonicalContractPayload,
      pin,
      prismaContract.expiresAtUtc,
      parties,
      signatures,
      milestones,
      parentId,
      prismaContract.issuerId,
    );
  }

  toPersistence(contract: Contract): ContractPersistenceModel {
    return {
      id: contract.id.value,
      issuerId: contract.issuerId,
      title: contract.title,
      status: contract.status.value,
      canonicalHashSha256: contract.canonicalHashSha256?.value,
      canonicalPayload: contract.canonicalPayload,
      verificationPinHash: contract.verificationPin.hashValue,
      expiresAtUtc: contract.expiresAtUtc,
      parentContractId: contract.parentContractId?.value,
    };
  }
}
