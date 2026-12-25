import { Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { ContractFullySignedEvent } from "../events/contract-fully-signed.event";
import { PdfEngineService } from "../pdf-engine.service";

@Injectable()
export class PdfGenerationListener {
  constructor(private readonly pdfEngineService: PdfEngineService) {}

  @OnEvent("contract.fully_signed", { async: true })
  async handleContractFullySigned(
    event: ContractFullySignedEvent,
  ): Promise<void> {
    try {
      await this.pdfEngineService.generateAndStorePdf(event.contractId);
    } catch {
      return;
    }
  }
}
