import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { Inject } from "@nestjs/common";
import * as crypto from "node:crypto";
import {
  CONTRACT_REPOSITORY_PORT,
  type IContractRepository,
} from "../../domain/ports/contract.repository.port";

import { Contract } from "../../domain/entities/contract.entity";
import { ContractId } from "../../domain/value-objects/contract-id.vo";
import { ContractStatus } from "../../domain/value-objects/contract-status.vo";
import { Sha256Hash } from "../../domain/value-objects/sha256-hash.vo";
import { VerificationPin } from "../../domain/value-objects/verification-pin.vo";
import { Money } from "../../domain/value-objects/money.vo";
import { ContractParty } from "../../domain/entities/contract-party.entity";
import { ContractMilestone } from "../../domain/entities/contract-milestone.entity";
import { CanonicalContractPayload } from "../../domain/types/canonical-contract.types";
import { canonicalize } from "../../../crypto-verification/rfc8785";

export interface MilestoneCreationInput {
  readonly title: string;
  readonly description: string;
  readonly deliverableCriteria: string;
  readonly amountCents: number;
  readonly currency: string;
  readonly estimatedDueDateUtc: Date;
}

export interface ContractTermsInput {
  readonly ipOwnershipHoldback: boolean;
  readonly scopeCreepProtection: boolean;
  readonly feedbackTimeoutHours: number;
  readonly visualSignatureHash?: string;
  readonly clauses?: ReadonlyArray<{
    readonly title: string;
    readonly bodyMarkdown: string;
  }>;
}

export class CreateContractCommand {
  constructor(
    public readonly title: string,
    public readonly category: string,
    public readonly freelancerEmail: string,
    public readonly freelancerName: string,
    public readonly clientEmail: string,
    public readonly clientName: string,
    public readonly clientTaxId: string,
    public readonly currency: string,
    public readonly terms: ContractTermsInput,
    public readonly milestones: readonly MilestoneCreationInput[],
    public readonly issuerId = "00000000-0000-4000-8000-000000000000",
  ) {}
}

@CommandHandler(CreateContractCommand)
export class CreateContractHandler implements ICommandHandler<CreateContractCommand> {
  constructor(
    @Inject(CONTRACT_REPOSITORY_PORT)
    private readonly repository: IContractRepository,
  ) {}

  async execute(command: CreateContractCommand): Promise<Contract> {
    const contractId = ContractId.create(crypto.randomUUID());
    const rawPin = "123456";
    const verificationPin = VerificationPin.createFromRaw(rawPin);

    const parties: ContractParty[] = [
      new ContractParty(
        crypto.randomUUID(),
        "ISSUER_FREELANCER",
        command.freelancerEmail,
      ),
      new ContractParty(
        crypto.randomUUID(),
        "RECIPIENT_CLIENT",
        command.clientEmail,
      ),
    ];

    const milestones: ContractMilestone[] = command.milestones.map((m) => {
      const money = Money.create(m.amountCents / 100, m.currency);
      return new ContractMilestone(
        crypto.randomUUID(),
        m.description || m.title,
        money,
      );
    });

    const canonicalPayload: CanonicalContractPayload = {
      schemaVersion: "1.0.0",
      contractId: contractId.value,
      parentContractHash: null,
      title: command.title,
      category: command.category,
      currency: command.currency,
      terms: command.terms,
      milestones: command.milestones,
      parties: [
        {
          role: "ISSUER_FREELANCER",
          email: command.freelancerEmail,
          name: command.freelancerName,
        },
        {
          role: "RECIPIENT_CLIENT",
          email: command.clientEmail,
          name: command.clientName,
          taxId: command.clientTaxId,
        },
      ],
      createdAtUtc: new Date().toISOString(),
    };

    const hashString = crypto
      .createHash("sha256")
      .update(canonicalize(canonicalPayload), "utf8")
      .digest("hex");

    const canonicalHash = Sha256Hash.create(hashString);
    const expiresAtUtc = new Date(Date.now() + 14 * 86400000);

    const contract = new Contract(
      contractId,
      command.title,
      ContractStatus.draft(),
      canonicalHash,
      canonicalPayload,
      verificationPin,
      expiresAtUtc,
      parties,
      [],
      milestones,
      undefined,
      command.issuerId,
    );

    await this.repository.save(contract);
    return contract;
  }
}
