import { Injectable } from "@nestjs/common";
import { EmailProvider, EmailPayload } from "./email-provider.interface";

@Injectable()
export class ResendProvider implements EmailProvider {
  private readonly apiKey: string;
  private readonly fromAddress: string;

  constructor() {
    this.apiKey = process.env.RESEND_API_KEY ?? "";
    this.fromAddress =
      process.env.EMAIL_FROM ??
      process.env.SMTP_FROM ??
      "IntelliContracts <noreply@localhost>";
  }

  async send(payload: EmailPayload): Promise<boolean> {
    if (!this.apiKey) {
      return false;
    }

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: this.fromAddress,
          to: [payload.to],
          subject: payload.subject,
          html: payload.html,
        }),
      });

      return response.ok;
    } catch {
      return false;
    }
  }
}
