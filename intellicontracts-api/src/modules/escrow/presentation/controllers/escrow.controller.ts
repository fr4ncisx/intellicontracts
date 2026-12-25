import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { CommandBus, QueryBus } from "@nestjs/cqrs";
import { JwtAuthGuard } from "../../../auth/presentation/guards/jwt-auth.guard";
import { CurrentUser } from "../../../auth/presentation/decorators/current-user.decorator";
import type { JwtUserPayload } from "../../../auth/infrastructure/jwt-token.service";
import { DepositEscrowCommand } from "../../application/commands/deposit-escrow.command";
import { ReleaseMilestoneEscrowCommand } from "../../application/commands/release-milestone-escrow.command";
import { GetEscrowSummaryQuery } from "../../application/queries/get-escrow-summary.query";
import {
  DepositEscrowSchema,
  ReleaseMilestoneEscrowSchema,
  type DepositEscrowInput,
  type ReleaseMilestoneEscrowInput,
} from "@intellicontracts/schemas";
import { ZodValidationPipe } from "../../../../shared/pipes/zod-validation.pipe";

@Controller("contracts/:id/escrow")
@UseGuards(JwtAuthGuard)
export class EscrowController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  async getSummary(
    @Param("id") contractId: string,
    @CurrentUser() user?: JwtUserPayload,
  ) {
    return this.queryBus.execute(
      new GetEscrowSummaryQuery(contractId, user?.sub, user?.email),
    );
  }

  @Post("deposit")
  @HttpCode(HttpStatus.OK)
  async deposit(
    @Param("id") contractId: string,
    @Body(new ZodValidationPipe(DepositEscrowSchema)) dto: DepositEscrowInput,
    @CurrentUser() user?: JwtUserPayload,
  ) {
    return this.commandBus.execute(
      new DepositEscrowCommand(
        contractId,
        dto.amountCents,
        dto.reference,
        user?.sub,
        user?.email,
      ),
    );
  }

  @Post("milestones/:milestoneId/release")
  @HttpCode(HttpStatus.OK)
  async releaseMilestone(
    @Param("id") contractId: string,
    @Param("milestoneId") milestoneId: string,
    @Body(new ZodValidationPipe(ReleaseMilestoneEscrowSchema))
    dto: ReleaseMilestoneEscrowInput,
    @CurrentUser() user?: JwtUserPayload,
  ) {
    return this.commandBus.execute(
      new ReleaseMilestoneEscrowCommand(
        contractId,
        milestoneId,
        dto.amountCents,
        dto.clientSignature,
        user?.sub,
        user?.email,
      ),
    );
  }
}
