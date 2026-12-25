import { Injectable, Logger } from "@nestjs/common";
import * as crypto from "node:crypto";
import { ContractStreamEvent } from "./contract-event-stream.service";

export interface WebhookDispatchResult {
  readonly success: boolean;
  readonly statusCode?: number;
  readonly error?: string;
}

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  signPayload(
    payloadString: string,
    secret: string,
    timestampSeconds: number,
  ): string {
    const signaturePayload = `${timestampSeconds}.${payloadString}`;
    const hmac = crypto.createHmac("sha256", secret);
    hmac.update(signaturePayload, "utf8");
    const signatureHex = hmac.digest("hex");
    return `t=${timestampSeconds},v1=${signatureHex}`;
  }

  verifySignature(
    payloadString: string,
    signatureHeader: string,
    secret: string,
    toleranceSeconds: number = 300,
  ): boolean {
    if (!signatureHeader || !secret) {
      return false;
    }

    const parts = signatureHeader.split(",");
    const timestampPart = parts.find((p) => p.startsWith("t="));
    const sigPart = parts.find((p) => p.startsWith("v1="));

    if (!timestampPart || !sigPart) {
      return false;
    }

    const timestamp = parseInt(timestampPart.substring(2), 10);
    const providedSignature = sigPart.substring(3);

    if (Number.isNaN(timestamp) || !providedSignature) {
      return false;
    }

    const currentSeconds = Math.floor(Date.now() / 1000);
    if (Math.abs(currentSeconds - timestamp) > toleranceSeconds) {
      return false;
    }

    const expectedSignatureHeader = this.signPayload(
      payloadString,
      secret,
      timestamp,
    );
    const expectedSigPart = expectedSignatureHeader
      .split(",")
      .find((p) => p.startsWith("v1="));
    const expectedSignature = expectedSigPart
      ? expectedSigPart.substring(3)
      : "";

    const providedBuffer = Buffer.from(providedSignature, "utf8");
    const expectedBuffer = Buffer.from(expectedSignature, "utf8");

    if (providedBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(providedBuffer, expectedBuffer);
  }

  /**
   * OWASP A10: Anti-SSRF Validation
   * Rejects loopback, link-local, private RFC 1918 CIDRs, and cloud metadata endpoints.
   */
  isSafeWebhookUrl(urlStr: string): boolean {
    try {
      const url = new URL(urlStr);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return false;
      }
      const hostname = url.hostname.toLowerCase();

      if (
        hostname === "localhost" ||
        hostname === "127.0.0.1" ||
        hostname === "::1" ||
        hostname === "0.0.0.0" ||
        hostname === "169.254.169.254" ||
        hostname.endsWith(".internal") ||
        hostname.endsWith(".local")
      ) {
        return false;
      }

      const ipv4Regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
      const match = hostname.match(ipv4Regex);
      if (match) {
        const o1 = Number(match[1]);
        const o2 = Number(match[2]);
        if (o1 === 10) return false;
        if (o1 === 172 && o2 >= 16 && o2 <= 31) return false;
        if (o1 === 192 && o2 === 168) return false;
        if (o1 === 127) return false;
        if (o1 === 169 && o2 === 254) return false;
        if (o1 === 0) return false;
      }

      return true;
    } catch {
      return false;
    }
  }

  async dispatchWebhook(
    targetUrl: string,
    event: ContractStreamEvent,
    secret: string,
  ): Promise<WebhookDispatchResult> {
    if (!this.isSafeWebhookUrl(targetUrl)) {
      this.logger.warn(
        `SSRF attempt blocked: Disallowed webhook target address: ${targetUrl}`,
      );
      return {
        success: false,
        error: "SSRF protection: Disallowed webhook target address",
      };
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const payloadString = JSON.stringify(event);
    const signatureHeader = this.signPayload(payloadString, secret, timestamp);

    try {
      const response = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "IntelliContracts-Webhook/1.0",
          "X-IntelliContracts-Signature": signatureHeader,
          "X-IntelliContracts-Timestamp": String(timestamp),
          "X-IntelliContracts-Event": event.eventType,
        },
        body: payloadString,
      });

      if (!response.ok) {
        this.logger.warn(
          `Webhook to ${targetUrl} returned status ${response.status}`,
        );
        return { success: false, statusCode: response.status };
      }

      return { success: true, statusCode: response.status };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unknown webhook dispatch failure";
      this.logger.error(`Webhook delivery to ${targetUrl} failed: ${message}`);
      return { success: false, error: message };
    }
  }
}
