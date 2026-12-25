import { Module } from "@nestjs/common";
import { PrismaService } from "../../shared/prisma/prisma.service";
import { PuppeteerPdfService } from "./providers/puppeteer-pdf.service";
import { S3StorageProvider } from "./providers/s3-storage.provider";
import { LocalStorageProvider } from "./providers/local-storage.provider";
import { HttpRfc3161Provider } from "./providers/http-rfc3161.provider";
import { PdfEngineService } from "./pdf-engine.service";
import { PdfEngineController } from "./pdf-engine.controller";
import { PdfGenerationListener } from "./listeners/pdf-generation.listener";

@Module({
  controllers: [PdfEngineController],
  providers: [
    PrismaService,
    PdfEngineService,
    PdfGenerationListener,
    PuppeteerPdfService,
    S3StorageProvider,
    LocalStorageProvider,
    HttpRfc3161Provider,
    {
      provide: "PDF_GENERATOR",
      useExisting: PuppeteerPdfService,
    },
    {
      provide: "STORAGE_PROVIDER",
      useFactory: (s3: S3StorageProvider, local: LocalStorageProvider) => {
        if (process.env.STORAGE_PROVIDER === "s3") {
          return s3;
        }
        return local;
      },
      inject: [S3StorageProvider, LocalStorageProvider],
    },
    {
      provide: "RFC3161_PROVIDER",
      useExisting: HttpRfc3161Provider,
    },
  ],
  exports: [PdfEngineService],
})
export class PdfEngineModule {}
