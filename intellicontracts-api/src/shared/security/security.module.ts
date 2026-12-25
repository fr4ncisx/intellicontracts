import { Module, Global } from "@nestjs/common";
import { RateLimiterService } from "./rate-limiter.service";
import { RateLimiterGuard } from "./rate-limiter.guard";
import { RolesGuard } from "./roles.guard";

@Global()
@Module({
  providers: [RateLimiterService, RateLimiterGuard, RolesGuard],
  exports: [RateLimiterService, RateLimiterGuard, RolesGuard],
})
export class SecurityModule {}
