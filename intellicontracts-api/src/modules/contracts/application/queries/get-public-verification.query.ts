import { QueryHandler, IQueryHandler } from "@nestjs/cqrs";
import { Inject, Optional } from "@nestjs/common";
import {
  CONTRACT_REPOSITORY_PORT,
  IContractRepository,
} from "../../domain/ports/contract.repository.port";
import { ContractNotFoundException } from "../../domain/exceptions/contract.exceptions";
import { CacheService } from "../../../../shared/cache/cache.service";

export class GetPublicVerificationQuery {
  constructor(public readonly contractId: string) {}
}

export interface PublicPartyReadModel {
  readonly role: string;
  readonly emailMasked: string;
}

export interface PublicVerificationReadModel {
  readonly id: string;
  readonly title: string;
  readonly status: string;
  readonly canonicalHashSha256?: string;
  readonly expiresAtUtc: Date;
  readonly parties: readonly PublicPartyReadModel[];
}

function maskEmail(email: string): string {
  const atIndex = email.indexOf("@");
  if (atIndex <= 1) {
    return "***" + email.slice(Math.max(0, atIndex));
  }
  return email[0] + "*".repeat(atIndex - 1) + email.slice(atIndex);
}

@QueryHandler(GetPublicVerificationQuery)
export class GetPublicVerificationHandler implements IQueryHandler<GetPublicVerificationQuery> {
  constructor(
    @Inject(CONTRACT_REPOSITORY_PORT)
    private readonly repository: IContractRepository,
    @Optional()
    private readonly cacheService?: CacheService,
  ) {}

  async execute(
    query: GetPublicVerificationQuery,
  ): Promise<PublicVerificationReadModel> {
    const cacheKey = `public:verify:${query.contractId}`;
    if (this.cacheService) {
      const cached = await this.cacheService.get<PublicVerificationReadModel>(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const contract = await this.repository.findByIdOrHash(query.contractId);

    if (!contract) {
      throw new ContractNotFoundException(query.contractId);
    }

    const result: PublicVerificationReadModel = {
      id: contract.id.value,
      title: contract.title,
      status: contract.status.value,
      canonicalHashSha256: contract.canonicalHashSha256?.value,
      expiresAtUtc: contract.expiresAtUtc,
      parties: contract.parties.map((p) => ({
        role: p.role,
        emailMasked: maskEmail(p.email),
      })),
    };

    if (this.cacheService) {
      await this.cacheService.set(cacheKey, result, 60);
    }

    return result;
  }
}
