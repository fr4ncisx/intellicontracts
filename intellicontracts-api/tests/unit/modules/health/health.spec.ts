import { describe, it, expect, beforeEach } from 'bun:test';
import { HealthController } from '../../../../src/modules/health/health.controller';
import { StorageHealthIndicator } from '../../../../src/modules/health/indicators/storage.health';
import { NotificationsHealthIndicator } from '../../../../src/modules/health/indicators/notifications.health';
import { PrismaService } from '../../../../src/shared/prisma/prisma.service';
import {
  HealthCheckService,
  PrismaHealthIndicator,
  MemoryHealthIndicator,
  HealthIndicatorService,
} from '@nestjs/terminus';

interface IndicatorData {
  readonly [key: string]: unknown;
}

interface MockStatusReport {
  readonly [key: string]: IndicatorData;
}

interface MockIndicatorSession {
  up(data?: IndicatorData): MockStatusReport;
  down(data?: IndicatorData): MockStatusReport;
}

type HealthCheckFn = () => Promise<IndicatorData>;

describe('Health & Observability Module', () => {
  let controller: HealthController;
  let storageHealth: StorageHealthIndicator;
  let notificationsHealth: NotificationsHealthIndicator;
  let healthCheckService: HealthCheckService;
  let prismaHealth: PrismaHealthIndicator;
  let memoryHealth: MemoryHealthIndicator;
  let prismaService: PrismaService;

  beforeEach(() => {
    // Mock health indicator service with concrete interfaces
    const mockIndicatorService = {
      check: (key: string): MockIndicatorSession => ({
        up: (data?: IndicatorData): MockStatusReport => ({
          [key]: { status: 'up', ...data },
        }),
        down: (data?: IndicatorData): MockStatusReport => ({
          [key]: { status: 'down', ...data },
        }),
      }),
    };

    storageHealth = new StorageHealthIndicator(mockIndicatorService as unknown as HealthIndicatorService);
    notificationsHealth = new NotificationsHealthIndicator(mockIndicatorService as unknown as HealthIndicatorService);

    prismaHealth = {
      pingCheck: async (key: string) => ({ [key]: { status: 'up' } }),
    } as unknown as PrismaHealthIndicator;

    memoryHealth = {
      checkHeap: async (key: string) => ({ [key]: { status: 'up' } }),
    } as unknown as MemoryHealthIndicator;

    healthCheckService = {
      check: async (checks: readonly HealthCheckFn[]) => {
        const results = await Promise.all(checks.map((fn) => fn()));
        const details = Object.assign({}, ...results);
        return {
          status: 'ok',
          info: details,
          error: {},
          details,
        };
      },
    } as unknown as HealthCheckService;

    prismaService = {} as unknown as PrismaService;

    controller = new HealthController(
      healthCheckService,
      prismaHealth,
      prismaService,
      memoryHealth,
      storageHealth,
      notificationsHealth,
    );
  });

  describe('Liveness Probe (/health/liveness)', () => {
    it('should return process liveness status with uptime and memory usage metrics', () => {
      const liveness = controller.getLiveness();

      expect(liveness.status).toBe('ok');
      expect(typeof liveness.uptime).toBe('number');
      expect(liveness.uptime).toBeGreaterThanOrEqual(0);
      expect(typeof liveness.timestamp).toBe('string');
      expect(liveness.memory.rssBytes).toBeGreaterThan(0);
      expect(liveness.memory.heapTotalBytes).toBeGreaterThan(0);
      expect(liveness.memory.heapUsedBytes).toBeGreaterThan(0);
    });
  });

  describe('StorageHealthIndicator', () => {
    it('should report healthy when local storage directory is accessible', async () => {
      process.env.STORAGE_PROVIDER = 'local';
      const result = await storageHealth.isHealthy('storage');

      expect(result.storage.status).toBe('up');
      expect(result.storage.provider).toBe('local');
    });

    it('should report healthy when S3 storage provider is configured', async () => {
      process.env.STORAGE_PROVIDER = 's3';
      process.env.AWS_ENDPOINT = 'http://localhost:9000';
      process.env.AWS_S3_BUCKET = 'intellicontracts-vault';

      const result = await storageHealth.isHealthy('storage');

      expect(result.storage.status).toBe('up');
      expect(result.storage.provider).toBe('s3');
      expect(result.storage.bucket).toBe('intellicontracts-vault');

      // Reset
      process.env.STORAGE_PROVIDER = 'local';
    });
  });

  describe('NotificationsHealthIndicator', () => {
    it('should report healthy when SMTP is configured', () => {
      process.env.EMAIL_PROVIDER = 'smtp';
      process.env.SMTP_HOST = 'localhost';
      process.env.SMTP_PORT = '1025';

      const result = notificationsHealth.isHealthy('mailer');

      expect(result.mailer.status).toBe('up');
      expect(result.mailer.provider).toBe('smtp');
    });

    it('should report down when Resend is chosen but API key is missing', () => {
      process.env.EMAIL_PROVIDER = 'resend';
      delete process.env.RESEND_API_KEY;

      const result = notificationsHealth.isHealthy('mailer');

      expect(result.mailer.status).toBe('down');
      expect(result.mailer.error).toBe('Missing RESEND_API_KEY');

      // Reset
      process.env.EMAIL_PROVIDER = 'smtp';
    });
  });

  describe('Readiness Probe (/health/readiness)', () => {
    it('should aggregate all subsystem indicators into a comprehensive health report', async () => {
      const readiness = await controller.getReadiness();

      expect(readiness.status).toBe('ok');
      expect(readiness.details.database).toBeDefined();
      expect(readiness.details.database.status).toBe('up');
      expect(readiness.details.storage).toBeDefined();
      expect(readiness.details.storage.status).toBe('up');
      expect(readiness.details.mailer).toBeDefined();
      expect(readiness.details.mailer.status).toBe('up');
    });

    it('should allow root health route /health to execute readiness checks', async () => {
      const rootHealth = await controller.getRootHealth();
      expect(rootHealth.status).toBe('ok');
    });
  });
});
