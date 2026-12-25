import { QueryHandler, IQueryHandler } from "@nestjs/cqrs";
import { Inject, ForbiddenException } from "@nestjs/common";
import {
  CONTRACT_REPOSITORY_PORT,
  IContractRepository,
} from "../../domain/ports/contract.repository.port";
import { ContractId } from "../../domain/value-objects/contract-id.vo";
import { ContractNotFoundException } from "../../domain/exceptions/contract.exceptions";
import { Contract } from "../../domain/entities/contract.entity";

export class GetContractAddendumsQuery {
  constructor(
    public readonly parentContractId: string,
    public readonly userId?: string,
    public readonly userEmail?: string,
  ) {}
}

@QueryHandler(GetContractAddendumsQuery)
export class GetContractAddendumsHandler implements IQueryHandler<GetContractAddendumsQuery> {
  constructor(
    @Inject(CONTRACT_REPOSITORY_PORT)
    private readonly repository: IContractRepository,
  ) {}

  async execute(query: GetContractAddendumsQuery): Promise<Contract[]> {
    const parentId = new ContractId(query.parentContractId);
    const parent = await this.repository.findById(parentId);

    if (!parent) {
      throw new ContractNotFoundException(query.parentContractId);
    }

    if (query.userId || query.userEmail) {
      const isParty = query.userEmail
        ? parent.parties.some(
            (p) => p.email.toLowerCase() === query.userEmail?.toLowerCase(),
          )
        : false;
      const isIssuer = query.userId ? parent.issuerId === query.userId : false;
      if (!isParty && !isIssuer) {
        throw new ForbiddenException(
          "Access to addendums is restricted to contract parties",
        );
      }
    }

    const addendums = await this.repository.findByParentId(parentId);
    return addendums;
  }
}
