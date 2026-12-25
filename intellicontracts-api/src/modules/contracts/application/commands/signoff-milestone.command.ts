import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { Inject } from "@nestjs/common";
import {
  CONTRACT_REPOSITORY_PORT,
  IContractRepository,
} from "../../domain/ports/contract.repository.port";
import { ContractId } from "../../domain/value-objects/contract-id.vo";
import {
  ContractNotFoundException,
  MilestoneNotFoundException,
} from "../../domain/exceptions/contract.exceptions";

import { Contract } from "../../domain/entities/contract.entity";
import { PrismaService } from "../../../../shared/prisma/prisma.service";

export class SignOffMilestoneCommand {
  constructor(
    public readonly contractId: string,
    public readonly milestoneId: string,
    public readonly clientSignatureBase64: string,
  ) {}
}

@CommandHandler(SignOffMilestoneCommand)
export class SignOffMilestoneHandler implements ICommandHandler<SignOffMilestoneCommand> {
  constructor(
    @Inject(CONTRACT_REPOSITORY_PORT)
    private readonly repository: IContractRepository,
    private readonly prisma: PrismaService,
  ) {}

  async execute(command: SignOffMilestoneCommand): Promise<Contract> {
    const contractId = ContractId.create(command.contractId);
    const contract = await this.repository.findById(contractId);

    if (!contract) {
      throw new ContractNotFoundException(command.contractId);
    }

    const milestone = contract.milestones.find(
      (m) => m.id === command.milestoneId,
    );
    if (!milestone) {
      throw new MilestoneNotFoundException(command.milestoneId);
    }

    await this.prisma.contractMilestone.update({
      where: { id: command.milestoneId },
      data: {
        isAccepted: true,
        acceptedAtUtc: new Date(),
        clientSignOffSignature: command.clientSignatureBase64,
      },
    });

    const refreshedContract = await this.repository.findById(contractId);
    return refreshedContract ?? contract;
  }
}
