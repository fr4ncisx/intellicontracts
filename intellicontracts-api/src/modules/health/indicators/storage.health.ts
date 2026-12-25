import { Injectable } from "@nestjs/common";
import { HealthIndicatorService } from "@nestjs/terminus";
import * as fs from "node:fs/promises";
import * as path from "node:path";

export interface StorageHealthDetails {
  readonly provider: string;
  readonly path?: string;
  readonly bucket?: string;
  readonly endpoint?: string;
  readonly error?: string;
}

export interface StorageHealthReport {
  readonly status: "up" | "down";
  readonly provider: string;
  readonly path?: string;
  readonly bucket?: string;
  readonly endpoint?: string;
  readonly error?: string;
}

export interface StorageHealthResult {
  readonly [key: string]: StorageHealthReport;
}

@Injectable()
export class StorageHealthIndicator {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  async isHealthy(key: string): Promise<StorageHealthResult> {
    const indicator = this.healthIndicatorService.check(key);
    const provider = process.env.STORAGE_PROVIDER ?? "local";

    try {
      if (provider === "s3") {
        const endpoint = process.env.AWS_ENDPOINT ?? "s3.amazonaws.com";
        const bucket = process.env.AWS_S3_BUCKET ?? "intellicontracts-vault";
        return indicator.up({
          provider: "s3",
          bucket,
          endpoint,
        }) as unknown as StorageHealthResult;
      }

      // Local storage check: verify directory exists or can be accessed
      const storageBaseDir = path.resolve(
        process.env.STORAGE_PATH ?? "./storage",
      );
      await fs.mkdir(storageBaseDir, { recursive: true });
      await fs.access(storageBaseDir);

      return indicator.up({
        provider: "local",
        path: storageBaseDir,
      }) as unknown as StorageHealthResult;
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Storage check failed";
      return indicator.down({
        provider,
        error: message,
      }) as unknown as StorageHealthResult;
    }
  }
}
