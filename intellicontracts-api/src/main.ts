import { NestFactory } from "@nestjs/core";
import { Logger, ValidationPipe } from "@nestjs/common";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { DomainExceptionFilter } from "./modules/contracts/presentation/filters/domain-exception.filter";
import { MemoryGuardService } from "./shared/memory/memory-guard.service";
import { PuppeteerPdfService } from "./modules/pdf-engine/providers/puppeteer-pdf.service";

/**
 * Initializes and bootstraps the IntelliContracts Core API application runtime.
 * Configures global security headers (Helmet), CORS validation, input validation pipes,
 * domain exception filters, and initiates runtime memory compaction and profile-based pre-warming.
 */
async function bootstrap(): Promise<void> {
  const logger = new Logger("Bootstrap");
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix("api/v1", {
    exclude: ["health", "health/{*path}"],
  });

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:", "blob:"],
          objectSrc: ["'none'"],
          upgradeInsecureRequests: [],
        },
      },
      crossOriginEmbedderPolicy: false,
      frameguard: { action: "deny" },
    }),
  );

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: false,
      transform: true,
    }),
  );

  app.useGlobalFilters(new DomainExceptionFilter());

  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((o) => o.trim())
    : ["http://localhost:3000", "http://127.0.0.1:3000"];

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        process.env.NODE_ENV !== "production"
      ) {
        callback(null, true);
      } else {
        callback(new Error("Blocked by CORS policy"));
      }
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "x-e2e-test",
      "Accept",
      "Range",
    ],
    credentials: true,
    exposedHeaders: [
      "X-RateLimit-Limit",
      "X-RateLimit-Remaining",
      "X-RateLimit-Reset",
      "Retry-After",
    ],
  });

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port);

  const memoryGuard = app.get(MemoryGuardService);
  memoryGuard.triggerDynamicCleanup("post-bootstrap");

  if (process.env.NODE_ENV === "production") {
    const prewarmTimer = setTimeout(async () => {
      try {
        const puppeteerPdf = app.get(PuppeteerPdfService);
        await puppeteerPdf.preWarmBrowser();
        memoryGuard.triggerDynamicCleanup("post-prewarm");
      } catch (error) {
        logger.warn(
          `Background Chromium pre-warming deferred: ${error instanceof Error ? error.message : "unknown error"}`,
        );
      }
    }, 1500);
    prewarmTimer.unref?.();
  }
}

bootstrap();
