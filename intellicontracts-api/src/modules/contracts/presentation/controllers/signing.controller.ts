import {
  Controller,
  Post,
  Body,
  Param,
  Ip,
  Headers,
  UseFilters,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { CommandBus } from "@nestjs/cqrs";
import { DomainExceptionFilter } from "../filters/domain-exception.filter";
import { SubmitClientSignatureCommand } from "../../application/commands/submit-client-signature.command";
import { RateLimiterGuard } from "../../../../shared/security/rate-limiter.guard";
import { RateLimit } from "../../../../shared/security/rate-limit.decorator";
import {
  SubmitClientSignatureSchema,
  type SubmitClientSignatureInput,
} from "@intellicontracts/schemas";
import { ZodValidationPipe } from "../../../../shared/pipes/zod-validation.pipe";

@Controller("contracts/signing")
@UseFilters(DomainExceptionFilter)
export class SigningController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post(":id/submit")
  @UseGuards(RateLimiterGuard)
  @RateLimit({ limit: 5, windowSeconds: 900 })
  @HttpCode(HttpStatus.OK)
  async submitSignature(
    @Param("id") contractId: string,
    @Body(new ZodValidationPipe(SubmitClientSignatureSchema))
    dto: SubmitClientSignatureInput,
    @Ip() ip: string,
    @Headers("user-agent") userAgent: string,
  ) {
    await this.commandBus.execute(
      new SubmitClientSignatureCommand(
        contractId,
        dto.pin,
        dto.publicKeyJwk,
        dto.signatureBase64,
        ip || "127.0.0.1",
        userAgent || "unknown",
      ),
    );
    return { success: true, message: "Signature registered successfully." };
  }
}
