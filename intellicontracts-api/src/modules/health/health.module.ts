import { Module } from "@nestjs/common";
import { TerminusModule } from "@nestjs/terminus";
import { HealthController } from "./health.controller";
import { PrismaService } from "../../shared/prisma/prisma.service";
import { StorageHealthIndicator } from "./indicators/storage.health";
import { NotificationsHealthIndicator } from "./indicators/notifications.health";

@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
  providers: [
    PrismaService,
    StorageHealthIndicator,
    NotificationsHealthIndicator,
  ],
})
export class HealthModule {}
