import { Module } from "@nestjs/common";
import { EventEmitterModule } from "@nestjs/event-emitter";
import { ScheduleModule } from "@nestjs/schedule";
import { ContractsModule } from "./modules/contracts/contracts.module";
import { CryptoVerificationModule } from "./modules/crypto-verification/crypto-verification.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { PdfEngineModule } from "./modules/pdf-engine/pdf-engine.module";
import { AuthModule } from "./modules/auth/auth.module";
import { EscrowModule } from "./modules/escrow/escrow.module";
import { RealtimeEventsModule } from "./modules/realtime-events/realtime-events.module";
import { HealthModule } from "./modules/health/health.module";
import { SecurityModule } from "./shared/security/security.module";
import { MemoryModule } from "./shared/memory/memory.module";
import { CacheModule } from "./shared/cache/cache.module";

import { AdminModule } from "./modules/admin/admin.module";

@Module({
  imports: [
    ScheduleModule.forRoot(),
    EventEmitterModule.forRoot(),
    MemoryModule,
    CacheModule,
    SecurityModule,
    HealthModule,
    AuthModule,
    AdminModule,
    ContractsModule,
    CryptoVerificationModule,
    NotificationsModule,
    PdfEngineModule,
    EscrowModule,
    RealtimeEventsModule,
  ],
})
export class AppModule {}
