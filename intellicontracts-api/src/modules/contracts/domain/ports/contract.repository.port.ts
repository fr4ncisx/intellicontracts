import { Contract } from "../entities/contract.entity";
import { ContractId } from "../value-objects/contract-id.vo";

export abstract class IContractRepository {
  abstract findById(id: ContractId): Promise<Contract | null>;
  abstract findByIdOrHash(idOrHash: string): Promise<Contract | null>;
  abstract save(contract: Contract): Promise<void>;
  abstract findExpiredPendingContracts(currentTime: Date): Promise<Contract[]>;
  abstract findByParentId(parentId: ContractId): Promise<Contract[]>;
  abstract findAll(
    status?: string,
    userId?: string,
    userEmail?: string,
  ): Promise<Contract[]>;
}

export const CONTRACT_REPOSITORY_PORT = Symbol("CONTRACT_REPOSITORY_PORT");
