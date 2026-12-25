import { Injectable } from "@nestjs/common";
import { HealthIndicatorService } from "@nestjs/terminus";

export interface NotificationHealthReport {
  readonly status: "up" | "down";
  readonly provider: string;
  readonly host?: string;
  readonly port?: string;
  readonly configured?: boolean;
  readonly error?: string;
}

export interface NotificationHealthResult {
  readonly [key: string]: NotificationHealthReport;
}

@Injectable()
export class NotificationsHealthIndicator {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  isHealthy(key: string): NotificationHealthResult {
    const indicator = this.healthIndicatorService.check(key);
    const provider = process.env.EMAIL_PROVIDER ?? "smtp";

    if (provider === "smtp") {
      const host = process.env.SMTP_HOST ?? "localhost";
      const port = process.env.SMTP_PORT ?? "1025";
      return indicator.up({
        provider: "smtp",
        host,
        port,
      }) as unknown as NotificationHealthResult;
    }

    if (provider === "resend") {
      const configured = Boolean(process.env.RESEND_API_KEY);
      if (configured) {
        return indicator.up({
          provider: "resend",
          configured: true,
        }) as unknown as NotificationHealthResult;
      }
      return indicator.down({
        provider: "resend",
        error: "Missing RESEND_API_KEY",
      }) as unknown as NotificationHealthResult;
    }

    return indicator.up({
      provider: "noop",
    }) as unknown as NotificationHealthResult;
  }
}
