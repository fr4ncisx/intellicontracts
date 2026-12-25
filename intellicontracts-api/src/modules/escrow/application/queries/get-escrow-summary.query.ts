import { QueryHandler, IQueryHandler } from "@nestjs/cqrs";
import { Inject, ForbiddenException, Optional } from "@nestjs/common";
import {
  ESCROW_REPOSITORY_PORT,
  type IEscrowRepository,
} from "../../domain/ports/escrow-repository.port";
import { EscrowNotFoundException } from "../../domain/exceptions/escrow.exceptions";
import { EscrowAccount } from "../../domain/entities/escrow-account.entity";
import { PrismaService } from "../../../../shared/prisma/prisma.service";

export class GetEscrowSummaryQuery {
  constructor(
    public readonly contractId: string,
    public readonly callerId?: string,
    public readonly callerEmail?: string,
  ) {}
}

@QueryHandler(GetEscrowSummaryQuery)
export class GetEscrowSummaryHandler implements IQueryHandler<
  GetEscrowSummaryQuery,
  EscrowAccount
> {
  constructor(
    @Inject(ESCROW_REPOSITORY_PORT)
    private readonly repository: IEscrowRepository,
    @Optional() private readonly prisma?: PrismaService,
  ) {}

  async execute(query: GetEscrowSummaryQuery): Promise<EscrowAccount> {
    if (this.prisma && (query.callerEmail || query.callerId)) {
      const contract = await this.prisma.contract.findUnique({
        where: { id: query.contractId },
        include: { parties: true },
      });
      if (contract) {
        const isParty = query.callerEmail
          ? contract.parties.some(
              (p) => p.email.toLowerCase() === query.callerEmail?.toLowerCase(),
            )
          : false;
        const isIssuer = query.callerId
          ? contract.issuerId === query.callerId
          : false;
        if (!isParty && !isIssuer) {
          throw new ForbiddenException(
            "Access to escrow summary is restricted to contract parties",
          );
        }
      }
    }

    const account = await this.repository.findByContractId(query.contractId);
    if (!account) {
      throw new EscrowNotFoundException(query.contractId);
    }
    return account;
  }
}
