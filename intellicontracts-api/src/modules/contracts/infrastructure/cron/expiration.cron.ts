import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { CommandBus } from "@nestjs/cqrs";
import { ExpireStaleContractsCommand } from "../../application/commands/expire-stale-contracts.command";

@Injectable()
export class ExpirationCron {
  private readonly logger = new Logger(ExpirationCron.name);

  constructor(private readonly commandBus: CommandBus) {}

  @Cron(CronExpression.EVERY_HOUR)
  async handleExpiration() {
    this.logger.log("Running contract expiration sweep...");
    try {
      const expiredCount = await this.commandBus.execute(
        new ExpireStaleContractsCommand(),
      );
      this.logger.log(`Successfully expired ${expiredCount} stale contracts.`);
    } catch (error) {
      this.logger.error("Failed to run contract expiration sweep", error);
    }
  }
}
