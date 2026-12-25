import { CommandHandler, ICommandHandler, EventBus } from "@nestjs/cqrs";
import { Inject } from "@nestjs/common";
import {
  CONTRACT_REPOSITORY_PORT,
  IContractRepository,
} from "../../domain/ports/contract.repository.port";

export class ExpireStaleContractsCommand {}

@CommandHandler(ExpireStaleContractsCommand)
export class ExpireStaleContractsHandler implements ICommandHandler<ExpireStaleContractsCommand> {
  constructor(
    @Inject(CONTRACT_REPOSITORY_PORT)
    private readonly repository: IContractRepository,
    private readonly eventBus: EventBus,
  ) {}

  async execute(_command: ExpireStaleContractsCommand): Promise<number> {
    const expiredContracts = await this.repository.findExpiredPendingContracts(
      new Date(),
    );
    let expiredCount = 0;

    for (const contract of expiredContracts) {
      contract.expire();
      await this.repository.save(contract);
      const events = contract.pullDomainEvents();
      for (const event of events) {
        this.eventBus.publish(event);
      }
      expiredCount++;
    }

    return expiredCount;
  }
}
