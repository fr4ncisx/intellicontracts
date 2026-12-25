import { EscrowAccount } from "../entities/escrow-account.entity";
import { EscrowTransaction } from "../entities/escrow-transaction.entity";

export const ESCROW_REPOSITORY_PORT = Symbol("ESCROW_REPOSITORY_PORT");

export interface IEscrowRepository {
  findByContractId(contractId: string): Promise<EscrowAccount | null>;
  save(account: EscrowAccount, transaction?: EscrowTransaction): Promise<void>;
}
