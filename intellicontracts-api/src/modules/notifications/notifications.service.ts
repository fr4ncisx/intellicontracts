import { Injectable, Inject, Optional } from "@nestjs/common";
import type { EmailProvider } from "./email-provider.interface";

@Injectable()
export class NotificationsService {
  constructor(
    @Optional()
    @Inject("EMAIL_PROVIDER")
    private readonly provider?: EmailProvider,
  ) {}

  private escapeHtml(val: string): string {
    return val
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  async sendSignatureRequest(
    recipientEmail: string,
    contractTitle: string,
    signUrl: string,
    pin: string,
  ): Promise<boolean> {
    if (!this.provider) {
      return false;
    }

    const safeTitle = this.escapeHtml(contractTitle);
    const safeSignUrl = this.escapeHtml(signUrl);
    const safePin = this.escapeHtml(pin);

    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: #111827; margin-bottom: 16px;">Signature Requested</h2>
        <p style="color: #4b5563; font-size: 16px; line-height: 24px;">
          You have been invited to cryptographically review and seal the agreement: <strong>${safeTitle}</strong>.
        </p>
        <div style="background-color: #f3f4f6; padding: 16px; border-radius: 6px; margin: 20px 0; text-align: center;">
          <span style="font-size: 14px; color: #6b7280; display: block; margin-bottom: 4px;">Security PIN (To Unmask Terms)</span>
          <span style="font-size: 28px; font-weight: bold; letter-spacing: 4px; color: #111827;">${safePin}</span>
        </div>
        <div style="text-align: center; margin-top: 24px;">
          <a href="${safeSignUrl}" style="background-color: #000000; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">
            Review & Sign Agreement
          </a>
        </div>
      </div>
    `;

    return this.provider.send({
      to: recipientEmail,
      subject: `[Action Required] Signature Requested: ${contractTitle}`,
      html,
    });
  }

  async sendExecutionNotice(
    freelancerEmail: string,
    clientEmail: string,
    contractTitle: string,
    contractHash: string,
    verifyUrl: string,
  ): Promise<boolean> {
    if (!this.provider) {
      return false;
    }

    const safeTitle = this.escapeHtml(contractTitle);
    const safeHash = this.escapeHtml(contractHash);
    const safeVerifyUrl = this.escapeHtml(verifyUrl);

    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: #059669; margin-bottom: 16px;">Agreement Cryptographically Executed</h2>
        <p style="color: #4b5563; font-size: 16px; line-height: 24px;">
          All parties have successfully signed and sealed the agreement: <strong>${safeTitle}</strong>.
        </p>
        <div style="background-color: #f3f4f6; padding: 16px; border-radius: 6px; margin: 20px 0;">
          <span style="font-size: 12px; color: #6b7280; display: block;">Immutable SHA-256 Hash:</span>
          <code style="font-size: 12px; word-break: break-all; color: #111827;">${safeHash}</code>
        </div>
        <div style="text-align: center; margin-top: 24px;">
          <a href="${safeVerifyUrl}" style="background-color: #000000; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">
            Verify Cryptographic Proof
          </a>
        </div>
      </div>
    `;

    const sendToFreelancer = this.provider.send({
      to: freelancerEmail,
      subject: `[Executed] Contract Sealed: ${contractTitle}`,
      html,
    });

    const sendToClient = this.provider.send({
      to: clientEmail,
      subject: `[Executed] Contract Sealed: ${contractTitle}`,
      html,
    });

    const results = await Promise.all([sendToFreelancer, sendToClient]);
    return results.every(Boolean);
  }

  async sendPasswordResetNotice(
    recipientEmail: string,
    resetUrl: string,
  ): Promise<boolean> {
    if (!this.provider) {
      return false;
    }

    const safeResetUrl = this.escapeHtml(resetUrl);

    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: #111827; margin-bottom: 16px;">Password Reset Request</h2>
        <p style="color: #4b5563; font-size: 16px; line-height: 24px;">
          We received a request to reset the password for your IntelliContracts account. This link will expire in 15 minutes.
        </p>
        <div style="text-align: center; margin: 24px 0;">
          <a href="${safeResetUrl}" style="background-color: #000000; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p style="color: #9ca3af; font-size: 12px; line-height: 18px;">
          If you did not request a password reset, please ignore this notice.
        </p>
      </div>
    `;

    return this.provider.send({
      to: recipientEmail,
      subject: "[IntelliContracts] Password Reset Request",
      html,
    });
  }
}
