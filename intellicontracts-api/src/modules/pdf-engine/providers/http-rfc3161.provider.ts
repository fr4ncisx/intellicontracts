import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import {
  IRfc3161Provider,
  Rfc3161Response,
} from "../interfaces/rfc3161-provider.interface";

@Injectable()
export class HttpRfc3161Provider implements IRfc3161Provider {
  private readonly tsaUrl: string;

  constructor() {
    this.tsaUrl = process.env.TSA_URL ?? "https://freetsa.org/tsr";
  }

  async requestTimestamp(digestSha256Hex: string): Promise<Rfc3161Response> {
    try {
      const derRequest = this.buildTimeStampRequest(digestSha256Hex);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const response = await fetch(this.tsaUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/timestamp-query",
        },
        body: new Uint8Array(derRequest),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new ServiceUnavailableException(
          `TSA authority returned status ${response.status}: ${response.statusText}`,
        );
      }

      const arrayBuffer = await response.arrayBuffer();
      const token = Buffer.from(arrayBuffer);

      return {
        token,
        timestampUtc: new Date(),
        authorityName: new URL(this.tsaUrl).hostname,
      };
    } catch (error: unknown) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }
      throw new ServiceUnavailableException(
        `Failed to reach Qualified TSA (${this.tsaUrl}): ${
          error instanceof Error ? error.message : "Network error"
        }`,
      );
    }
  }

  private buildTimeStampRequest(digestSha256Hex: string): Buffer {
    const hashBytes = Buffer.from(digestSha256Hex, "hex");
    const prefix = Buffer.from([
      0x30, 0x3a, 0x02, 0x01, 0x01, 0x30, 0x31, 0x30, 0x0d, 0x06, 0x09, 0x60,
      0x86, 0x48, 0x01, 0x65, 0x03, 0x04, 0x02, 0x01, 0x05, 0x00, 0x04, 0x20,
    ]);
    const suffix = Buffer.from([0x01, 0x01, 0xff]);

    return Buffer.concat([prefix, hashBytes, suffix]);
  }
}
