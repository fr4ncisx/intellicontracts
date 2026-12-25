import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { Inject, ForbiddenException, Optional } from "@nestjs/common";
import {
  ESCROW_REPOSITORY_PORT,
  type IEscrowRepository,
} from "../../domain/ports/escrow-repository.port";
import { EscrowNotFoundException } from "../../domain/exceptions/escrow.exceptions";
import { EscrowAccount } from "../../domain/entities/escrow-account.entity";
import { PrismaService } from "../../../../shared/prisma/prisma.service";

export class DepositEscrowCommand {
  constructor(
    public readonly contractId: string,
    public readonly amountCents: number,
    public readonly reference: string,
    public readonly callerId?: string,
    public readonly callerEmail?: string,
  ) {}
}

@CommandHandler(DepositEscrowCommand)
export class DepositEscrowHandler implements ICommandHandler<
  DepositEscrowCommand,
  EscrowAccount
> {
  constructor(
    @Inject(ESCROW_REPOSITORY_PORT)
    private readonly repository: IEscrowRepository,
    @Optional() private readonly prisma?: PrismaService,
  ) {}

  async execute(command: DepositEscrowCommand): Promise<EscrowAccount> {
    if (this.prisma && (command.callerEmail || command.callerId)) {
      const contract = await this.prisma.contract.findUnique({
        where: { id: command.contractId },
        include: { parties: true },
      });
      if (contract) {
        const isParty = command.callerEmail
          ? contract.parties.some(
              (p) => p.email.toLowerCase() === command.callerEmail?.toLowerCase(),
            )
          : false;
        const isIssuer = command.callerId
          ? contract.issuerId === command.callerId
          : false;
        if (!isParty && !isIssuer) {
          throw new ForbiddenException(
            "Only contract parties can deposit funds into escrow",
          );
        }
      }
    }

    const account = await this.repository.findByContractId(command.contractId);
    if (!account) {
      throw new EscrowNotFoundException(command.contractId);
    }

    const tx = account.deposit(command.amountCents, command.reference);
    await this.repository.save(account, tx);
    return account;
  }
}
