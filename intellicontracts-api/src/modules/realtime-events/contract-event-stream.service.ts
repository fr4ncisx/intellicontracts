import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
  Optional,
} from "@nestjs/common";
import { Subject, Observable } from "rxjs";
import { filter, map } from "rxjs/operators";
import { Client } from "pg";
import * as crypto from "node:crypto";

export type ContractEventType =
  | "CONTRACT_PUBLISHED"
  | "SIGNATURE_SUBMITTED"
  | "CONTRACT_FULLY_SIGNED"
  | "MILESTONE_ACCEPTED"
  | "ADDENDUM_CREATED"
  | "ESCROW_DEPOSITED"
  | "ESCROW_RELEASED"
  | "IP_RELEASE_ISSUED";

export interface ContractStreamEvent {
  readonly contractId: string;
  readonly eventType: ContractEventType;
  readonly timestampUtc: string;
  readonly payload: Record<string, unknown>;
}

export interface SseMessageEvent {
  data: string;
  type?: string;
  id?: string;
  retry?: number;
}

interface DistributedEventEnvelope {
  readonly originInstanceId: string;
  readonly event: ContractStreamEvent;
}

@Injectable()
export class ContractEventStreamService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(ContractEventStreamService.name);
  private readonly instanceId = crypto.randomUUID();
  private readonly eventSubject = new Subject<ContractStreamEvent>();
  private pgSubscriberClient: Client | null = null;
  private pgPublisherClient: Client | null = null;
  private isDestroyed = false;

  constructor(@Optional() private readonly connectionString?: string) {}

  async onModuleInit(): Promise<void> {
    const connStr = this.connectionString || process.env.DATABASE_URL;
    if (!connStr) {
      return;
    }

    try {
      this.pgSubscriberClient = new Client({ connectionString: connStr });
      await this.pgSubscriberClient.connect();
      await this.pgSubscriberClient.query("LISTEN contract_events");

      this.pgSubscriberClient.on("notification", (msg) => {
        if (msg.channel === "contract_events" && msg.payload) {
          try {
            const envelope = JSON.parse(
              msg.payload,
            ) as DistributedEventEnvelope;
            if (envelope.originInstanceId !== this.instanceId) {
              this.eventSubject.next(envelope.event);
            }
          } catch {
            return;
          }
        }
      });

      this.pgSubscriberClient.on("error", () => {
        this.reconnectSubscriber(connStr);
      });

      this.pgPublisherClient = new Client({ connectionString: connStr });
      await this.pgPublisherClient.connect();
    } catch (err) {
      this.logger.warn(`PostgreSQL notification listener unavailable: ${err}`);
    }
  }

  private reconnectSubscriber(connStr: string): void {
    if (this.isDestroyed) {
      return;
    }
    setTimeout(async () => {
      try {
        if (this.pgSubscriberClient) {
          await this.pgSubscriberClient.end().catch(() => {});
        }
        this.pgSubscriberClient = new Client({ connectionString: connStr });
        await this.pgSubscriberClient.connect();
        await this.pgSubscriberClient.query("LISTEN contract_events");
      } catch {
        this.reconnectSubscriber(connStr);
      }
    }, 5000);
  }

  emitContractEvent(event: ContractStreamEvent): void {
    this.eventSubject.next(event);
    if (this.pgPublisherClient) {
      const envelope: DistributedEventEnvelope = {
        originInstanceId: this.instanceId,
        event,
      };
      void this.pgPublisherClient
        .query("SELECT pg_notify('contract_events', $1)", [
          JSON.stringify(envelope),
        ])
        .catch(() => {});
    }
  }

  getContractEventObservable(contractId: string): Observable<SseMessageEvent> {
    return this.eventSubject.asObservable().pipe(
      filter((e) => e.contractId === contractId),
      map((e) => ({
        data: JSON.stringify(e),
        type: e.eventType,
        id: `${e.contractId}-${Date.now()}`,
        retry: 5000,
      })),
    );
  }

  async onModuleDestroy(): Promise<void> {
    this.isDestroyed = true;
    if (this.pgSubscriberClient) {
      await this.pgSubscriberClient.end().catch(() => {});
    }
    if (this.pgPublisherClient) {
      await this.pgPublisherClient.end().catch(() => {});
    }
  }
}
