import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Res,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
  NotFoundException,
  UseGuards,
} from "@nestjs/common";
import type { Response } from "express";
import * as crypto from "node:crypto";
import { PrismaService } from "../../shared/prisma/prisma.service";
import { PdfEngineService } from "./pdf-engine.service";
import { RateLimiterGuard } from "../../shared/security/rate-limiter.guard";
import { RateLimit } from "../../shared/security/rate-limit.decorator";

@Controller("contracts")
export class PdfEngineController {
  constructor(
    private readonly pdfEngineService: PdfEngineService,
    private readonly prisma: PrismaService,
  ) {}

  @Get(":id/pdf")
  @UseGuards(RateLimiterGuard)
  @RateLimit({ limit: 15, windowSeconds: 60 })
  async getContractPdf(
    @Param("id") contractId: string,
    @Query("pin") pin?: string,
    @Query("token") token?: string,
    @Query("redirect") redirect?: string,
    @Res() res?: Response,
  ) {
    const contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
      include: { parties: true },
    });

    if (!contract) {
      throw new NotFoundException("Contract not found");
    }

    const isAuthorized = this.isAuthorizedAccess(contract, pin, token);
    if (!isAuthorized) {
      throw new UnauthorizedException(
        "Valid 6-digit PIN or authorization token required",
      );
    }

    const downloadUrl =
      await this.pdfEngineService.getPdfDownloadUrl(contractId);

    if (redirect === "true" && res) {
      return res.redirect(downloadUrl);
    }

    if (res) {
      return res.status(200).json({
        contractId,
        downloadUrl,
        expiresInSeconds: 900,
      });
    }

    return {
      contractId,
      downloadUrl,
      expiresInSeconds: 900,
    };
  }

  @Post(":id/ip-release")
  @UseGuards(RateLimiterGuard)
  @RateLimit({ limit: 5, windowSeconds: 60 })
  @HttpCode(HttpStatus.CREATED)
  async generateIpReleaseCertificate(
    @Param("id") contractId: string,
    @Query("pin") pin?: string,
    @Query("token") token?: string,
  ) {
    const contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
      include: { parties: true },
    });

    if (!contract) {
      throw new NotFoundException("Contract not found");
    }

    const isAuthorized = this.isAuthorizedAccess(contract, pin, token);
    if (!isAuthorized) {
      throw new UnauthorizedException(
        "Valid 6-digit PIN or authorization token required",
      );
    }

    return this.pdfEngineService.generateAndStoreIpReleaseCertificate(
      contractId,
    );
  }

  @Get(":id/ip-release")
  @UseGuards(RateLimiterGuard)
  @RateLimit({ limit: 15, windowSeconds: 60 })
  async getIpReleaseCertificate(
    @Param("id") contractId: string,
    @Query("pin") pin?: string,
    @Query("token") token?: string,
  ) {
    const contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
      include: { parties: true },
    });

    if (!contract) {
      throw new NotFoundException("Contract not found");
    }

    const isAuthorized = this.isAuthorizedAccess(contract, pin, token);
    if (!isAuthorized) {
      throw new UnauthorizedException(
        "Valid 6-digit PIN or authorization token required",
      );
    }

    const downloadUrl =
      await this.pdfEngineService.getIpReleaseCertificateDownloadUrl(
        contractId,
      );
    return {
      contractId,
      downloadUrl,
      expiresInSeconds: 900,
    };
  }

  private isAuthorizedAccess(
    contract: {
      readonly verificationPinHash: string;
      readonly parties: readonly { readonly invitationToken: string | null }[];
    },
    pin?: string,
    token?: string,
  ): boolean {
    if (token) {
      const party = contract.parties.find((p) => p.invitationToken === token);
      if (party) {
        return true;
      }
    }

    if (pin) {
      const pinHash = crypto
        .createHash("sha256")
        .update(pin, "utf8")
        .digest("hex");
      const inputBuf = Buffer.from(pinHash, "utf8");
      const expectedBuf = Buffer.from(contract.verificationPinHash, "utf8");
      if (
        inputBuf.length === expectedBuf.length &&
        crypto.timingSafeEqual(inputBuf, expectedBuf)
      ) {
        return true;
      }
    }

    return false;
  }
}
