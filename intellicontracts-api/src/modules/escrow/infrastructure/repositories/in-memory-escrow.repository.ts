import { Injectable, Optional } from "@nestjs/common";
import * as crypto from "node:crypto";
import {
  EscrowAccount,
  EscrowState,
} from "../../domain/entities/escrow-account.entity";
import { EscrowTransaction } from "../../domain/entities/escrow-transaction.entity";
import type { IEscrowRepository } from "../../domain/ports/escrow-repository.port";
import { PrismaService } from "../../../../shared/prisma/prisma.service";

@Injectable()
export class InMemoryEscrowRepository implements IEscrowRepository {
  private readonly store = new Map<string, EscrowAccount>();

  constructor(
    @Optional()
    private readonly prisma?: PrismaService,
  ) {}

  async findByContractId(contractId: string): Promise<EscrowAccount | null> {
    const existing = this.store.get(contractId);
    if (existing) {
      return existing;
    }

    if (!this.prisma) {
      return null;
    }

    const contract = await this.prisma.contract
      .findUnique({
        where: { id: contractId },
        include: { milestones: true },
      })
      .catch(() => null);

    if (!contract) {
      return null;
    }

    const totalRequiredCents = contract.milestones.reduce(
      (sum, m) => sum + Number(m.amountCents),
      0,
    );
    const currency = contract.milestones[0]?.currency || "USD";

    const account = new EscrowAccount(
      crypto.randomUUID(),
      contractId,
      currency,
      totalRequiredCents,
      0,
      0,
      0,
      EscrowState.UNFUNDED,
      [],
    );

    this.store.set(contractId, account);
    return account;
  }

  async save(
    account: EscrowAccount,
    _transaction?: EscrowTransaction,
  ): Promise<void> {
    this.store.set(account.contractId, account);
  }
}
