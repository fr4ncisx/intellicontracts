import {
  Inject,
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import * as crypto from "node:crypto";
import { PrismaService } from "../../shared/prisma/prisma.service";
import { MemoryGuardService } from "../../shared/memory/memory-guard.service";
import type {
  IPdfGenerator,
  ContractPdfData,
  IpReleaseCertificatePdfData,
} from "./interfaces/pdf-generator.interface";
import type { IStorageProvider } from "./interfaces/storage-provider.interface";
import type { IRfc3161Provider } from "./interfaces/rfc3161-provider.interface";

@Injectable()
export class PdfEngineService {
  private readonly inFlightGenerations = new Map<
    string,
    Promise<{ pdfStorageKey: string; pdfBinarySha256: string }>
  >();
  private readonly inFlightIpReleaseGenerations = new Map<
    string,
    Promise<{
      certificateStorageKey: string;
      sha256: string;
      downloadUrl: string;
    }>
  >();

  constructor(
    private readonly prisma: PrismaService,
    @Inject("PDF_GENERATOR") private readonly pdfGenerator: IPdfGenerator,
    @Inject("STORAGE_PROVIDER")
    private readonly storageProvider: IStorageProvider,
    @Inject("RFC3161_PROVIDER")
    private readonly rfc3161Provider: IRfc3161Provider,
    private readonly memoryGuard?: MemoryGuardService,
  ) {}

  async generateAndStorePdf(
    contractId: string,
  ): Promise<{ pdfStorageKey: string; pdfBinarySha256: string }> {
    const existingPromise = this.inFlightGenerations.get(contractId);
    if (existingPromise) {
      return existingPromise;
    }

    const task = (async () => {
      try {
        const contract = await this.prisma.contract.findUnique({
          where: { id: contractId },
          include: {
            parties: {
              include: {
                signature: true,
              },
            },
          },
        });

        if (!contract) {
          throw new NotFoundException(`Contract ${contractId} not found`);
        }

        // Fast-path: Si el PDF ya fue generado y persistido, retornar de inmediato (idempotencia pura)
        if (contract.pdfStorageKey && contract.pdfBinarySha256) {
          return {
            pdfStorageKey: contract.pdfStorageKey,
            pdfBinarySha256: contract.pdfBinarySha256,
          };
        }

        const digestHex =
          contract.canonicalHashSha256 ??
          crypto
            .createHash("sha256")
            .update(JSON.stringify(contract.canonicalPayload))
            .digest("hex");
        const rfcResponse =
          await this.rfc3161Provider.requestTimestamp(digestHex);

        const pdfData: ContractPdfData = {
          id: contract.id,
          title: contract.title,
          category: contract.category,
          canonicalHashSha256: digestHex,
          canonicalPayload: contract.canonicalPayload as Record<
            string,
            unknown
          >,
          parties: contract.parties.map(
            (p: {
              role: string;
              legalName: string;
              email: string;
              taxIdentifier: string;
              publicKeyJwk: unknown;
            }) => ({
              role: p.role,
              legalName: p.legalName,
              email: p.email,
              taxIdentifier: p.taxIdentifier,
              publicKeyJwk: p.publicKeyJwk as Record<string, unknown>,
            }),
          ),
          signatures: contract.parties
            .filter(
              (p: {
                signature: {
                  signatureBase64: string;
                  signedAtUtc: Date;
                  ipHash: string;
                } | null;
              }) => p.signature !== null,
            )
            .map(
              (p: {
                role: string;
                signature: {
                  signatureBase64: string;
                  signedAtUtc: Date;
                  ipHash: string;
                } | null;
              }) => ({
                partyRole: p.role,
                signatureBase64: p.signature!.signatureBase64,
                signedAtUtc: p.signature!.signedAtUtc,
                ipHash: p.signature!.ipHash,
              }),
            ),
          rfc3161Timestamp: rfcResponse.timestampUtc.toISOString(),
          verificationUrl: this.getVerificationUrl(digestHex),
        };

        const pdfBuffer = await this.pdfGenerator.generateContractPdf(pdfData);
        const pdfBinarySha256 = crypto
          .createHash("sha256")
          .update(pdfBuffer)
          .digest("hex");
        const storageKey = `contracts/${contract.id}/${pdfBinarySha256}.pdf`;

        await this.storageProvider.uploadFile(
          storageKey,
          pdfBuffer,
          "application/pdf",
        );

        await this.prisma.contract.update({
          where: { id: contractId },
          data: {
            pdfStorageKey: storageKey,
            pdfBinarySha256,
            rfc3161Token: Buffer.from(rfcResponse.token),
          },
        });

        // Liberar buffers grandes inmediatamente tras almacenar en S3
        this.memoryGuard?.triggerDynamicCleanup("post-pdf-generation");

        return { pdfStorageKey: storageKey, pdfBinarySha256 };
      } finally {
        this.inFlightGenerations.delete(contractId);
      }
    })();

    this.inFlightGenerations.set(contractId, task);
    return task;
  }

  async getPdfDownloadUrl(
    contractId: string,
    expiresInSeconds = 900,
  ): Promise<string> {
    let contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
    });

    if (!contract) {
      throw new NotFoundException("Contract not found");
    }

    if (!contract.pdfStorageKey) {
      await this.generateAndStorePdf(contractId);
      contract = await this.prisma.contract.findUnique({
        where: { id: contractId },
      });
      if (!contract?.pdfStorageKey) {
        throw new NotFoundException(
          "Certified contract PDF has not yet been generated",
        );
      }
    }

    return this.storageProvider.getDownloadUrl(
      contract!.pdfStorageKey!,
      expiresInSeconds,
    );
  }

  async getPdfBuffer(
    contractId: string,
  ): Promise<{ buffer: Buffer; filename: string }> {
    const contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
    });

    if (!contract?.pdfStorageKey) {
      throw new NotFoundException(
        "Certified contract PDF has not yet been generated",
      );
    }

    const buffer = await this.storageProvider.getFileBuffer(
      contract.pdfStorageKey,
    );
    return {
      buffer,
      filename: `${contract.title.replace(/[^a-zA-Z0-9_-]/g, "_")}_certified.pdf`,
    };
  }

  async generateAndStoreIpReleaseCertificate(contractId: string): Promise<{
    certificateStorageKey: string;
    sha256: string;
    downloadUrl: string;
  }> {
    const existing = this.inFlightIpReleaseGenerations.get(contractId);
    if (existing) {
      return existing;
    }

    const task = (async () => {
      try {
        const contract = await this.prisma.contract.findUnique({
          where: { id: contractId },
          include: {
            parties: true,
            milestones: true,
          },
        });

        if (!contract) {
          throw new NotFoundException(`Contract ${contractId} not found`);
        }

        if (contract.status !== "FULLY_SIGNED") {
          throw new BadRequestException(
            "Contract must be FULLY_SIGNED before issuing an IP Release Certificate.",
          );
        }

        const allMilestonesAccepted =
          contract.milestones.length > 0 &&
          contract.milestones.every(
            (m: { isAccepted: boolean }) => m.isAccepted,
          );
        if (!allMilestonesAccepted) {
          throw new BadRequestException(
            "All contractual deliverable milestones must be formally accepted before IP release discharge.",
          );
        }

        const issuer = contract.parties.find(
          (p: { role: string }) => p.role === "ISSUER_FREELANCER",
        );
        const client = contract.parties.find(
          (p: { role: string }) => p.role === "RECIPIENT_CLIENT",
        );

        const totalCents = contract.milestones.reduce(
          (acc: number, m: { amountCents: bigint | number }) =>
            acc + Number(m.amountCents),
          0,
        );
        const currency = contract.milestones[0]?.currency ?? "USD";

        const certData: IpReleaseCertificatePdfData = {
          contractId: contract.id,
          contractTitle: contract.title,
          canonicalHashSha256:
            contract.canonicalHashSha256 ?? "UNSPECIFIED_HASH",
          issuerName: issuer?.legalName ?? "Freelancer Developer",
          issuerEmail: issuer?.email ?? "unspecified@contract.local",
          clientName: client?.legalName ?? "Client Representative",
          clientEmail: client?.email ?? "unspecified@contract.local",
          totalValueFormatted: `$${(totalCents / 100).toLocaleString()} ${currency}`,
          releaseDateUtc: new Date().toISOString(),
          milestones: contract.milestones.map(
            (m: {
              title: string;
              amountCents: bigint | number;
              currency: string;
              acceptedAtUtc: Date | null;
            }) => ({
              title: m.title,
              amountFormatted: `$${(Number(m.amountCents) / 100).toLocaleString()} ${m.currency}`,
              acceptedAtUtc: m.acceptedAtUtc?.toISOString(),
            }),
          ),
          verificationUrl: this.getVerificationUrl(
            contract.canonicalHashSha256 ?? "UNSPECIFIED_HASH",
          ),
        };

        const certPdfBuffer =
          await this.pdfGenerator.generateIpReleaseCertificatePdf(certData);
        const sha256 = crypto
          .createHash("sha256")
          .update(certPdfBuffer)
          .digest("hex");
        const certificateStorageKey = `contracts/${contract.id}/ip-release-certificate.pdf`;

        await this.storageProvider.uploadFile(
          certificateStorageKey,
          certPdfBuffer,
          "application/pdf",
        );
        const downloadUrl = await this.storageProvider.getDownloadUrl(
          certificateStorageKey,
          900,
        );

        this.memoryGuard?.triggerDynamicCleanup("post-ip-release-generation");

        return {
          certificateStorageKey,
          sha256,
          downloadUrl,
        };
      } finally {
        this.inFlightIpReleaseGenerations.delete(contractId);
      }
    })();

    this.inFlightIpReleaseGenerations.set(contractId, task);
    return task;
  }

  async getIpReleaseCertificateDownloadUrl(
    contractId: string,
    expiresInSeconds = 900,
  ): Promise<string> {
    const certificateStorageKey = `contracts/${contractId}/ip-release-certificate.pdf`;
    return this.storageProvider.getDownloadUrl(
      certificateStorageKey,
      expiresInSeconds,
    );
  }

  private getVerificationUrl(hash: string): string {
    let baseUrl = process.env.APP_VERIFY_BASE_URL;

    if (!baseUrl && process.env.APP_URL) {
      const appUrl = process.env.APP_URL.endsWith("/")
        ? process.env.APP_URL.slice(0, -1)
        : process.env.APP_URL;
      baseUrl = `${appUrl}/verify`;
    }

    if (!baseUrl) {
      baseUrl = "http://localhost:3000/verify";
    }

    while (baseUrl.endsWith("/")) {
      baseUrl = baseUrl.slice(0, -1);
    }
    return `${baseUrl}/${hash}`;
  }
}
