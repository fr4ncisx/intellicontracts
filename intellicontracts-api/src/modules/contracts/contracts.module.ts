import { Module } from "@nestjs/common";
import { CqrsModule } from "@nestjs/cqrs";
import { ScheduleModule } from "@nestjs/schedule";
import { EventEmitterModule } from "@nestjs/event-emitter";

import { PrismaService } from "../../shared/prisma/prisma.service";
import { CryptoVerificationModule } from "../crypto-verification/crypto-verification.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { PdfEngineModule } from "../pdf-engine/pdf-engine.module";
import { AuthModule } from "../auth/auth.module";

import { CONTRACT_REPOSITORY_PORT } from "./domain/ports/contract.repository.port";
import { SIGNATURE_VERIFIER_PORT } from "./domain/ports/signature-verifier.port";
import { PrismaContractRepository } from "./infrastructure/repositories/prisma-contract.repository";
import { CryptoSignatureVerifierAdapter } from "./infrastructure/adapters/crypto-signature-verifier.adapter";
import { ContractMapper } from "./infrastructure/mappers/contract.mapper";
import { ExpirationCron } from "./infrastructure/cron/expiration.cron";

import { CreateContractHandler } from "./application/commands/create-contract.command";
import { PublishContractHandler } from "./application/commands/publish-contract.command";
import { SubmitClientSignatureHandler } from "./application/commands/submit-client-signature.command";
import { CreateAddendumHandler } from "./application/commands/create-addendum.command";
import { SignOffMilestoneHandler } from "./application/commands/signoff-milestone.command";
import { UnlockPublicVerificationHandler } from "./application/commands/unlock-public-verification.command";
import { ExpireStaleContractsHandler } from "./application/commands/expire-stale-contracts.command";

import { GetContractByIdHandler } from "./application/queries/get-contract-by-id.query";
import { ListContractsHandler } from "./application/queries/list-contracts.query";
import { GetPublicVerificationHandler } from "./application/queries/get-public-verification.query";
import { GetContractAddendumsHandler } from "./application/queries/get-contract-addendums.query";
import { ContractFullySignedEventHandler } from "./application/events/contract-fully-signed.handler";

import { ContractsController } from "./presentation/controllers/contracts.controller";
import { SigningController } from "./presentation/controllers/signing.controller";
import { PublicVerificationController } from "./presentation/controllers/public-verification.controller";
import { AddendumController } from "./presentation/controllers/addendum.controller";
import { TemplatesController } from "./presentation/controllers/templates.controller";
import { TemplatesService } from "./application/services/templates.service";

const CommandHandlers = [
  CreateContractHandler,
  PublishContractHandler,
  SubmitClientSignatureHandler,
  CreateAddendumHandler,
  SignOffMilestoneHandler,
  UnlockPublicVerificationHandler,
  ExpireStaleContractsHandler,
];

const QueryHandlers = [
  GetContractByIdHandler,
  ListContractsHandler,
  GetPublicVerificationHandler,
  GetContractAddendumsHandler,
];

const EventHandlers = [ContractFullySignedEventHandler];

@Module({
  imports: [
    CqrsModule,
    ScheduleModule.forRoot(),
    EventEmitterModule.forRoot(),
    CryptoVerificationModule,
    NotificationsModule,
    PdfEngineModule,
    AuthModule,
  ],
  controllers: [
    TemplatesController,
    SigningController,
    PublicVerificationController,
    AddendumController,
    ContractsController,
  ],
  providers: [
    PrismaService,
    ContractMapper,
    ExpirationCron,
    CryptoSignatureVerifierAdapter,
    TemplatesService,
    {
      provide: CONTRACT_REPOSITORY_PORT,
      useClass: PrismaContractRepository,
    },
    {
      provide: SIGNATURE_VERIFIER_PORT,
      useClass: CryptoSignatureVerifierAdapter,
    },
    ...CommandHandlers,
    ...QueryHandlers,
    ...EventHandlers,
  ],
  exports: [CONTRACT_REPOSITORY_PORT, SIGNATURE_VERIFIER_PORT],
})
export class ContractsModule {}
