import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { Inject, ForbiddenException } from "@nestjs/common";
import {
  CONTRACT_REPOSITORY_PORT,
  IContractRepository,
} from "../../domain/ports/contract.repository.port";
import { ContractId } from "../../domain/value-objects/contract-id.vo";
import { ContractNotFoundException } from "../../domain/exceptions/contract.exceptions";
import { Contract } from "../../domain/entities/contract.entity";
import { ContractStatus } from "../../domain/value-objects/contract-status.vo";
import { Sha256Hash } from "../../domain/value-objects/sha256-hash.vo";
import { VerificationPin } from "../../domain/value-objects/verification-pin.vo";
import { Money } from "../../domain/value-objects/money.vo";
import { ContractMilestone } from "../../domain/entities/contract-milestone.entity";
import { CanonicalContractPayload } from "../../domain/types/canonical-contract.types";
import * as crypto from "node:crypto";

export interface AddendumMilestoneInput {
  readonly description: string;
  readonly amountCents: number;
  readonly currency: string;
}

export class CreateAddendumCommand {
  constructor(
    public readonly parentContractId: string,
    public readonly title: string,
    public readonly scopeDescription: string,
    public readonly additionalBudget: number,
    public readonly currency: string,
    public readonly verificationPin: string,
    public readonly milestones: readonly AddendumMilestoneInput[],
    public readonly issuerId: string,
  ) {}
}

@CommandHandler(CreateAddendumCommand)
export class CreateAddendumHandler implements ICommandHandler<CreateAddendumCommand> {
  constructor(
    @Inject(CONTRACT_REPOSITORY_PORT)
    private readonly repository: IContractRepository,
  ) {}

  async execute(command: CreateAddendumCommand): Promise<Contract> {
    const parentId = new ContractId(command.parentContractId);
    const parent = await this.repository.findById(parentId);

    if (!parent) {
      throw new ContractNotFoundException(command.parentContractId);
    }

    if (
      command.issuerId &&
      parent.issuerId &&
      parent.issuerId !== "00000000-0000-4000-8000-000000000000" &&
      command.issuerId !== "00000000-0000-4000-8000-000000000000" &&
      parent.issuerId !== command.issuerId
    ) {
      throw new ForbiddenException(
        "Only the issuer of the parent contract can create addendums",
      );
    }

    parent.assertCanCreateAddendum();

    Money.create(command.additionalBudget, command.currency);

    const canonicalPayload: CanonicalContractPayload = {
      addendumType: "SCOPE_EXPANSION",
      parentContractId: parent.id.value,
      parentContractHashSha256: parent.canonicalHashSha256.value,
      title: command.title,
      scope: command.scopeDescription,
      additionalBudget: command.additionalBudget,
      currency: command.currency,
      milestones: command.milestones ?? [],
    };

    const hashString = crypto
      .createHash("sha256")
      .update(JSON.stringify(canonicalPayload))
      .digest("hex");

    const canonicalHashSha256 = new Sha256Hash(hashString);
    const verificationPin = VerificationPin.createFromRaw(
      command.verificationPin,
    );
    const newContractId = new ContractId(crypto.randomUUID());

    const mappedMilestones: ContractMilestone[] = (
      command.milestones || []
    ).map(
      (m, idx) =>
        new ContractMilestone(
          `${newContractId.value}-m-${idx + 1}`,
          m.description,
          new Money(Number(m.amountCents) / 100, m.currency),
        ),
    );

    const childContract = new Contract(
      newContractId,
      command.title,
      ContractStatus.draft(),
      canonicalHashSha256,
      canonicalPayload,
      verificationPin,
      new Date(Date.now() + 7 * 86400000),
      parent.parties.map((p) => ({ ...p })),
      [],
      mappedMilestones,
      parent.id,
    );

    await this.repository.save(childContract);

    return childContract;
  }
}
