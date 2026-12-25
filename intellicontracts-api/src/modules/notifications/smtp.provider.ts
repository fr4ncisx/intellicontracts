import { Injectable } from "@nestjs/common";
import * as nodemailer from "nodemailer";
import { EmailProvider, EmailPayload } from "./email-provider.interface";

@Injectable()
export class SmtpProvider implements EmailProvider {
  private readonly transporter: nodemailer.Transporter | null = null;
  private readonly fromAddress: string;

  constructor() {
    this.fromAddress =
      process.env.SMTP_FROM ??
      process.env.EMAIL_FROM ??
      "noreply@intellicontracts.com";
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT ?? "587");
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (host) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        ...(user && pass ? { auth: { user, pass } } : {}),
      });
    }
  }

  async send(payload: EmailPayload): Promise<boolean> {
    if (!this.transporter) {
      return false;
    }

    try {
      await this.transporter.sendMail({
        from: this.fromAddress,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
      });
      return true;
    } catch {
      return false;
    }
  }
}
