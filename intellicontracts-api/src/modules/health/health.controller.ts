import { Controller, Get } from "@nestjs/common";
import {
  HealthCheck,
  HealthCheckService,
  MemoryHealthIndicator,
  PrismaHealthIndicator,
} from "@nestjs/terminus";
import { PrismaService } from "../../shared/prisma/prisma.service";
import { StorageHealthIndicator } from "./indicators/storage.health";
import { NotificationsHealthIndicator } from "./indicators/notifications.health";

@Controller("health")
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly prismaHealth: PrismaHealthIndicator,
    private readonly prisma: PrismaService,
    private readonly memory: MemoryHealthIndicator,
    private readonly storageHealth: StorageHealthIndicator,
    private readonly notificationsHealth: NotificationsHealthIndicator,
  ) {}

  /**
   * Kubernetes / Process Liveness probe.
   * Quick check to confirm process is responsive and not locked in an infinite loop.
   */
  @Get("liveness")
  getLiveness() {
    const mem = process.memoryUsage();
    return {
      status: "ok",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      memory: {
        rssBytes: mem.rss,
        heapTotalBytes: mem.heapTotal,
        heapUsedBytes: mem.heapUsed,
      },
    };
  }

  /**
   * Kubernetes / System Readiness probe.
   * Deep check verifying database connectivity, storage vault access, and mailer availability.
   */
  @Get("readiness")
  @HealthCheck()
  getReadiness() {
    return this.health.check([
      () => this.prismaHealth.pingCheck("database", this.prisma),
      () => this.memory.checkHeap("memory_heap", 300 * 1024 * 1024),
      () => this.storageHealth.isHealthy("storage"),
      () => this.notificationsHealth.isHealthy("mailer"),
    ]);
  }

  /**
   * Root health summary alias.
   */
  @Get()
  @HealthCheck()
  getRootHealth() {
    return this.getReadiness();
  }
}
