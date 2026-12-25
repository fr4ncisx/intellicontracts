import { Module } from "@nestjs/common";
import { CqrsModule } from "@nestjs/cqrs";
import { PrismaService } from "../../shared/prisma/prisma.service";
import { AuthModule } from "../auth/auth.module";
import { ESCROW_REPOSITORY_PORT } from "./domain/ports/escrow-repository.port";
import { InMemoryEscrowRepository } from "./infrastructure/repositories/in-memory-escrow.repository";
import { DepositEscrowHandler } from "./application/commands/deposit-escrow.command";
import { ReleaseMilestoneEscrowHandler } from "./application/commands/release-milestone-escrow.command";
import { GetEscrowSummaryHandler } from "./application/queries/get-escrow-summary.query";
import { EscrowController } from "./presentation/controllers/escrow.controller";

const CommandHandlers = [DepositEscrowHandler, ReleaseMilestoneEscrowHandler];

const QueryHandlers = [GetEscrowSummaryHandler];

@Module({
  imports: [CqrsModule, AuthModule],
  controllers: [EscrowController],
  providers: [
    PrismaService,
    {
      provide: ESCROW_REPOSITORY_PORT,
      useClass: InMemoryEscrowRepository,
    },
    ...CommandHandlers,
    ...QueryHandlers,
  ],
  exports: [ESCROW_REPOSITORY_PORT],
})
export class EscrowModule {}
