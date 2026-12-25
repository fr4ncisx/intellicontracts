import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseFilters,
  UseGuards,
} from "@nestjs/common";
import { CommandBus, QueryBus } from "@nestjs/cqrs";
import { DomainExceptionFilter } from "../filters/domain-exception.filter";
import { CreateAddendumCommand } from "../../application/commands/create-addendum.command";
import { GetContractAddendumsQuery } from "../../application/queries/get-contract-addendums.query";
import {
  CreateAddendumSchema,
  type CreateAddendumInput,
} from "@intellicontracts/schemas";
import { ZodValidationPipe } from "../../../../shared/pipes/zod-validation.pipe";
import { JwtAuthGuard } from "../../../auth/presentation/guards/jwt-auth.guard";
import { CurrentUser } from "../../../auth/presentation/decorators/current-user.decorator";
import type { JwtUserPayload } from "../../../auth/infrastructure/jwt-token.service";

@Controller("contracts/:id/addendums")
@UseFilters(DomainExceptionFilter)
export class AddendumController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async createAddendum(
    @Param("id") parentId: string,
    @Body(new ZodValidationPipe(CreateAddendumSchema)) dto: CreateAddendumInput,
    @CurrentUser() user?: JwtUserPayload,
  ) {
    const issuerId = user?.sub || "00000000-0000-4000-8000-000000000000";

    const childContract = await this.commandBus.execute(
      new CreateAddendumCommand(
        parentId,
        dto.title,
        dto.scopeDescription,
        dto.additionalBudget,
        dto.currency,
        dto.verificationPin,
        dto.milestones || [],
        issuerId,
      ),
    );
    return childContract;
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async getAddendums(
    @Param("id") parentId: string,
    @CurrentUser() user?: JwtUserPayload,
  ) {
    return this.queryBus.execute(
      new GetContractAddendumsQuery(parentId, user?.sub, user?.email),
    );
  }
}
