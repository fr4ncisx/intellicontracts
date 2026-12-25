import { EventsHandler, IEventHandler } from "@nestjs/cqrs";
import { Logger } from "@nestjs/common";
import { ContractFullySignedDomainEvent } from "../../domain/events/contract-fully-signed.domain-event";
import { PdfEngineService } from "../../../pdf-engine/pdf-engine.service";

@EventsHandler(ContractFullySignedDomainEvent)
export class ContractFullySignedEventHandler
  implements IEventHandler<ContractFullySignedDomainEvent>
{
  private readonly logger = new Logger(ContractFullySignedEventHandler.name);

  constructor(private readonly pdfEngineService: PdfEngineService) {}

  async handle(event: ContractFullySignedDomainEvent): Promise<void> {
    try {
      this.logger.log(
        `Asynchronous PDF dispatch scheduled for contract: ${event.contractId}`,
      );
      queueMicrotask(async () => {
        try {
          await this.pdfEngineService.generateAndStorePdf(event.contractId);
          this.logger.log(
            `Asynchronous PDF generation completed for contract: ${event.contractId}`,
          );
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : String(err);
          this.logger.error(
            `Failed asynchronous PDF generation for contract ${event.contractId}: ${message}`,
          );
        }
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(
        `Failed to schedule PDF generation for contract ${event.contractId}: ${message}`,
      );
    }
  }
}
