import { Controller, Sse, Param } from "@nestjs/common";
import { Observable } from "rxjs";
import {
  ContractEventStreamService,
  SseMessageEvent,
} from "./contract-event-stream.service";

@Controller("contracts")
export class ContractEventsController {
  constructor(
    private readonly eventStreamService: ContractEventStreamService,
  ) {}

  @Sse(":id/events")
  streamContractEvents(
    @Param("id") contractId: string,
  ): Observable<SseMessageEvent> {
    return this.eventStreamService.getContractEventObservable(contractId);
  }
}
