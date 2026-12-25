import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Ip,
  UseFilters,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { CommandBus, QueryBus } from "@nestjs/cqrs";
import { DomainExceptionFilter } from "../filters/domain-exception.filter";
import { GetPublicVerificationQuery } from "../../application/queries/get-public-verification.query";
import { UnlockPublicVerificationCommand } from "../../application/commands/unlock-public-verification.command";
import {
  UnlockPublicContractSchema,
  type UnlockPublicContractInput,
} from "@intellicontracts/schemas";
import { ZodValidationPipe } from "../../../../shared/pipes/zod-validation.pipe";
import { RateLimiterGuard } from "../../../../shared/security/rate-limiter.guard";
import { RateLimit } from "../../../../shared/security/rate-limit.decorator";

@Controller("public/contracts")
@UseFilters(DomainExceptionFilter)
export class PublicVerificationController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get(":id")
  @UseGuards(RateLimiterGuard)
  @RateLimit({ limit: 60, windowSeconds: 60 })
  async getPublicVerification(@Param("id") id: string) {
    return this.queryBus.execute(new GetPublicVerificationQuery(id));
  }

  @Post(":id/unlock")
  @UseGuards(RateLimiterGuard)
  @RateLimit({ limit: 5, windowSeconds: 900 })
  @HttpCode(HttpStatus.OK)
  async unlockContract(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(UnlockPublicContractSchema))
    dto: UnlockPublicContractInput,
    @Ip() ip: string,
  ) {
    const unmaskedContract = await this.commandBus.execute(
      new UnlockPublicVerificationCommand(id, dto.pin, ip || "127.0.0.1"),
    );
    return unmaskedContract;
  }
}
