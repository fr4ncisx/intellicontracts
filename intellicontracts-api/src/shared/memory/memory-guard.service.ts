import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";

export interface MemoryMetrics {
  heapUsedMb: number;
  heapTotalMb: number;
  rssMb: number;
  externalMb: number;
  heapRatioPercent: number;
  gcAvailable: boolean;
  lastCleanupTimestamp: string | null;
}

interface GlobalWithGc {
  gc?: (full?: boolean) => void;
  Bun?: {
    gc?: (force?: boolean) => void;
  };
}

@Injectable()
export class MemoryGuardService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MemoryGuardService.name);
  private monitoringInterval: NodeJS.Timeout | null = null;
  private lastCleanup: Date | null = null;
  private readonly maxHeapRatio: number;
  private readonly maxRssBytes: number;

  constructor() {
    this.maxHeapRatio = Number(process.env.MAX_HEAP_RATIO ?? 0.8);
    const maxRssMb = Number(process.env.MAX_RSS_MB ?? 480);
    this.maxRssBytes = maxRssMb * 1024 * 1024;
  }

  private getGcFunction(): ((force?: boolean) => void) | null {
    const g = globalThis as unknown as GlobalWithGc;
    if (typeof g.gc === "function") {
      return g.gc;
    }
    if (typeof g.Bun?.gc === "function") {
      return g.Bun.gc;
    }
    return null;
  }

  onModuleInit(): void {
    const isGcAvailable = this.getGcFunction() !== null;
    this.logger.log(
      `[MemoryGuard] Initialized (Ceiling RSS: ${Math.round(this.maxRssBytes / 1024 / 1024)}MB, GC Manual: ${isGcAvailable})`,
    );

    this.monitoringInterval = setInterval(() => {
      this.evaluateAndClean();
    }, 30_000);
    this.monitoringInterval.unref?.();
  }

  onModuleDestroy(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }

  public getMemoryMetrics(): MemoryMetrics {
    const usage = process.memoryUsage();
    const heapUsedMb = Number((usage.heapUsed / 1024 / 1024).toFixed(2));
    const heapTotalMb = Number((usage.heapTotal / 1024 / 1024).toFixed(2));
    const rssMb = Number((usage.rss / 1024 / 1024).toFixed(2));
    const externalMb = Number((usage.external / 1024 / 1024).toFixed(2));
    const heapRatioPercent = Number(
      ((usage.heapUsed / (usage.heapTotal || 1)) * 100).toFixed(1),
    );

    return {
      heapUsedMb,
      heapTotalMb,
      rssMb,
      externalMb,
      heapRatioPercent,
      gcAvailable: this.getGcFunction() !== null,
      lastCleanupTimestamp: this.lastCleanup?.toISOString() ?? null,
    };
  }

  public triggerDynamicCleanup(reason = "manual-trigger"): boolean {
    const gc = this.getGcFunction();
    if (!gc) {
      return false;
    }

    const before = process.memoryUsage();
    gc(true);
    const after = process.memoryUsage();

    const freedHeapMb = Number(
      ((before.heapUsed - after.heapUsed) / 1024 / 1024).toFixed(2),
    );
    this.lastCleanup = new Date();

    this.logger.debug(
      `[MemoryGuard] Garbage Collection executed (${reason}). Freed Heap: ${freedHeapMb} MB | Current RSS: ${(after.rss / 1024 / 1024).toFixed(2)} MB`,
    );
    return true;
  }

  private evaluateAndClean(): void {
    const usage = process.memoryUsage();
    const heapRatio = usage.heapUsed / (usage.heapTotal || 1);
    const shouldCompact =
      heapRatio > this.maxHeapRatio || usage.rss > this.maxRssBytes;

    if (shouldCompact) {
      this.logger.warn(
        `[MemoryGuard] Memory pressure detected (Heap ratio: ${(heapRatio * 100).toFixed(1)}%, RSS: ${(usage.rss / 1024 / 1024).toFixed(1)} MB). Executing dynamic compaction...`,
      );
      this.triggerDynamicCleanup("pressure-threshold");
    }
  }
}
