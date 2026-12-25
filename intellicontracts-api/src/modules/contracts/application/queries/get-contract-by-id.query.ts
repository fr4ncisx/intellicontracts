import { QueryHandler, IQueryHandler } from "@nestjs/cqrs";
import { Inject, ForbiddenException } from "@nestjs/common";
import {
  CONTRACT_REPOSITORY_PORT,
  IContractRepository,
} from "../../domain/ports/contract.repository.port";
import { ContractId } from "../../domain/value-objects/contract-id.vo";
import { ContractNotFoundException } from "../../domain/exceptions/contract.exceptions";
import { Contract } from "../../domain/entities/contract.entity";

export class GetContractByIdQuery {
  constructor(
    public readonly contractId: string,
    public readonly userId?: string,
    public readonly userEmail?: string,
  ) {}
}

@QueryHandler(GetContractByIdQuery)
export class GetContractByIdHandler implements IQueryHandler<GetContractByIdQuery> {
  constructor(
    @Inject(CONTRACT_REPOSITORY_PORT)
    private readonly repository: IContractRepository,
  ) {}

  async execute(query: GetContractByIdQuery): Promise<Contract> {
    const contractId = ContractId.create(query.contractId);
    const contract = await this.repository.findById(contractId);

    if (!contract) {
      throw new ContractNotFoundException(query.contractId);
    }

    if (query.userId || query.userEmail) {
      const isParty = query.userEmail
        ? contract.parties.some(
            (p) => p.email.toLowerCase() === query.userEmail?.toLowerCase(),
          )
        : false;
      const isIssuer = query.userId ? contract.issuerId === query.userId : false;

      if (!isParty && !isIssuer) {
        throw new ForbiddenException(
          "Access to contract is restricted to contract parties",
        );
      }
    }

    return contract;
  }
}
