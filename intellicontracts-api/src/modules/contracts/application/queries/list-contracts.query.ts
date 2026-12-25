import { QueryHandler, IQueryHandler } from "@nestjs/cqrs";
import { Inject } from "@nestjs/common";
import {
  CONTRACT_REPOSITORY_PORT,
  IContractRepository,
} from "../../domain/ports/contract.repository.port";
import { Contract } from "../../domain/entities/contract.entity";

export class ListContractsQuery {
  constructor(
    public readonly status?: string,
    public readonly userId?: string,
    public readonly userEmail?: string,
  ) {}
}

@QueryHandler(ListContractsQuery)
export class ListContractsHandler implements IQueryHandler<ListContractsQuery> {
  constructor(
    @Inject(CONTRACT_REPOSITORY_PORT)
    private readonly repository: IContractRepository,
  ) {}

  async execute(query: ListContractsQuery): Promise<Contract[]> {
    return this.repository.findAll(query.status, query.userId, query.userEmail);
  }
}
