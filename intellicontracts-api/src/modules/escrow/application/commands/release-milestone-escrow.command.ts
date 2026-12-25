import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { Inject, ForbiddenException, Optional } from "@nestjs/common";
import {
  ESCROW_REPOSITORY_PORT,
  type IEscrowRepository,
} from "../../domain/ports/escrow-repository.port";
import { EscrowNotFoundException } from "../../domain/exceptions/escrow.exceptions";
import { EscrowAccount } from "../../domain/entities/escrow-account.entity";
import { PrismaService } from "../../../../shared/prisma/prisma.service";

export class ReleaseMilestoneEscrowCommand {
  constructor(
    public readonly contractId: string,
    public readonly milestoneId: string,
    public readonly amountCents: number,
    public readonly clientSignature: string,
    public readonly callerId?: string,
    public readonly callerEmail?: string,
  ) {}
}

@CommandHandler(ReleaseMilestoneEscrowCommand)
export class ReleaseMilestoneEscrowHandler implements ICommandHandler<
  ReleaseMilestoneEscrowCommand,
  EscrowAccount
> {
  constructor(
    @Inject(ESCROW_REPOSITORY_PORT)
    private readonly repository: IEscrowRepository,
    @Optional() private readonly prisma?: PrismaService,
  ) {}

  async execute(
    command: ReleaseMilestoneEscrowCommand,
  ): Promise<EscrowAccount> {
    if (this.prisma && (command.callerEmail || command.callerId)) {
      const contract = await this.prisma.contract.findUnique({
        where: { id: command.contractId },
        include: { parties: true },
      });
      if (contract) {
        const isClient = command.callerEmail
          ? contract.parties.some(
              (p) =>
                p.email.toLowerCase() === command.callerEmail?.toLowerCase() &&
                p.role === "RECIPIENT_CLIENT",
            )
          : false;
        const isIssuer = command.callerId
          ? contract.issuerId === command.callerId
          : false;
        if (!isClient && !isIssuer) {
          throw new ForbiddenException(
            "Only the paying client or contract issuer can authorize milestone escrow releases",
          );
        }
      }
    }

    const account = await this.repository.findByContractId(command.contractId);
    if (!account) {
      throw new EscrowNotFoundException(command.contractId);
    }

    const tx = account.releaseMilestone(
      command.milestoneId,
      command.amountCents,
      command.clientSignature,
    );
    await this.repository.save(account, tx);
    return account;
  }
}
