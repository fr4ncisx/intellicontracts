import { Module } from "@nestjs/common";
import { ContractEventStreamService } from "./contract-event-stream.service";
import { WebhooksService } from "./webhooks.service";
import { ContractEventsController } from "./contract-events.controller";

@Module({
  controllers: [ContractEventsController],
  providers: [ContractEventStreamService, WebhooksService],
  exports: [ContractEventStreamService, WebhooksService],
})
export class RealtimeEventsModule {}
