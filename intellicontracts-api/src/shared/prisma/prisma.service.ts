import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool, type PoolConfig } from "pg";

/**
 * PostgreSQL connection pool and Prisma ORM lifecycle manager.
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private readonly pool: Pool;

  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL environment variable is mandatory and not set.");
    }
    const isSslRequired =
      connectionString.includes("sslmode=require") ||
      process.env.NODE_ENV === "production";

    const min = Number(process.env.DATABASE_POOL_MIN ?? 2);
    const max = Number(process.env.DATABASE_POOL_MAX ?? 30);
    const idleTimeoutMillis = Number(
      process.env.DATABASE_POOL_IDLE_TIMEOUT_MS ?? 30000,
    );
    const connectionTimeoutMillis = Number(
      process.env.DATABASE_POOL_CONNECT_TIMEOUT_MS ?? 5000,
    );
    const statementTimeout = Number(
      process.env.DATABASE_STATEMENT_TIMEOUT_MS ?? 5000,
    );

    const poolConfig: PoolConfig = {
      connectionString,
      ssl: isSslRequired
        ? { rejectUnauthorized: process.env.NODE_ENV === "production" }
        : false,
      min,
      max,
      idleTimeoutMillis,
      connectionTimeoutMillis,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10000,
      ...(statementTimeout > 0
        ? { options: `-c statement_timeout=${statementTimeout}` }
        : {}),
    };

    const pool = new Pool(poolConfig);
    const adapter = new PrismaPg(pool);

    super({ adapter });
    this.pool = pool;

    this.logger.log(
      `[PrismaService] Initialized (Pool: [min: ${min}, max: ${max}], IdleTimeout: ${idleTimeoutMillis}ms, KeepAlive: true)`,
    );
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    await this.pool.end();
  }
}
