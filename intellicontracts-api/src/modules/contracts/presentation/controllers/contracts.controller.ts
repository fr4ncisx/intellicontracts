import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseFilters,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { CommandBus, QueryBus } from "@nestjs/cqrs";
import { DomainExceptionFilter } from "../filters/domain-exception.filter";
import { CreateContractCommand } from "../../application/commands/create-contract.command";
import { PublishContractCommand } from "../../application/commands/publish-contract.command";
import { SignOffMilestoneCommand } from "../../application/commands/signoff-milestone.command";
import { GetContractByIdQuery } from "../../application/queries/get-contract-by-id.query";
import { ListContractsQuery } from "../../application/queries/list-contracts.query";
import {
  CreateContractSchema,
  PublishContractSchema,
  SignoffMilestoneSchema,
  type CreateContractInput,
  type PublishContractInput,
  type SignoffMilestoneInput,
} from "@intellicontracts/schemas";
import { ZodValidationPipe } from "../../../../shared/pipes/zod-validation.pipe";
import { JwtAuthGuard } from "../../../auth/presentation/guards/jwt-auth.guard";
import { CurrentUser } from "../../../auth/presentation/decorators/current-user.decorator";
import type { JwtUserPayload } from "../../../auth/infrastructure/jwt-token.service";

@Controller("contracts")
@UseFilters(DomainExceptionFilter)
export class ContractsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async createContract(
    @Body(new ZodValidationPipe(CreateContractSchema)) dto: CreateContractInput,
    @CurrentUser() user?: JwtUserPayload,
  ) {
    return this.commandBus.execute(
      new CreateContractCommand(
        dto.title,
        dto.category,
        dto.freelancerEmail,
        dto.freelancerName,
        dto.clientEmail,
        dto.clientName,
        dto.clientTaxId,
        dto.currency,
        dto.terms,
        dto.milestones.map((m) => ({
          ...m,
          estimatedDueDateUtc: m.estimatedDueDateUtc
            ? new Date(m.estimatedDueDateUtc)
            : new Date(Date.now() + 30 * 86400000),
        })),
        user?.sub,
      ),
    );
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async listContracts(
    @Query("status") status?: string,
    @CurrentUser() user?: JwtUserPayload,
  ) {
    return this.queryBus.execute(
      new ListContractsQuery(status, user?.sub, user?.email),
    );
  }

  @Get(":id")
  @UseGuards(JwtAuthGuard)
  async getContractById(
    @Param("id") id: string,
    @CurrentUser() user?: JwtUserPayload,
  ) {
    return this.queryBus.execute(
      new GetContractByIdQuery(id, user?.sub, user?.email),
    );
  }

  @Post(":id/publish")
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async publishContract(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(PublishContractSchema))
    dto: PublishContractInput,
    @CurrentUser() user?: JwtUserPayload,
  ) {
    await this.commandBus.execute(
      new PublishContractCommand(
        id,
        dto.freelancerPublicKeyJwk,
        dto.signatureBase64,
        new Date(dto.expiresAtUtc),
        dto.clientSignBaseUrl,
        user?.sub,
      ),
    );
    return {
      success: true,
      message: "Contract published and signing invitations dispatched.",
    };
  }

  @Post(":id/milestones/:milestoneId/signoff")
  @HttpCode(HttpStatus.OK)
  async signOffMilestone(
    @Param("id") id: string,
    @Param("milestoneId") milestoneId: string,
    @Body(new ZodValidationPipe(SignoffMilestoneSchema))
    dto: SignoffMilestoneInput,
  ) {
    const updated = await this.commandBus.execute(
      new SignOffMilestoneCommand(id, milestoneId, dto.clientSignatureBase64),
    );
    return updated;
  }
}
