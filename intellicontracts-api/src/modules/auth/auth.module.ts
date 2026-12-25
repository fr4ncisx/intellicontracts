import { Module } from "@nestjs/common";
import { CqrsModule } from "@nestjs/cqrs";
import { PrismaService } from "../../shared/prisma/prisma.service";
import { PasswordHasherService } from "./infrastructure/password-hasher.service";
import { JwtTokenService } from "./infrastructure/jwt-token.service";
import { GoogleOAuthService } from "./infrastructure/google-oauth.service";
import { TotpService } from "./infrastructure/totp.service";
import { RegisterUserHandler } from "./application/commands/register-user.command";
import { LoginUserHandler } from "./application/commands/login-user.command";
import { AuthController } from "./presentation/controllers/auth.controller";
import { JwtAuthGuard } from "./presentation/guards/jwt-auth.guard";
import { NotificationsModule } from "../notifications/notifications.module";

@Module({
  imports: [CqrsModule, NotificationsModule],
  controllers: [AuthController],
  providers: [
    PrismaService,
    PasswordHasherService,
    JwtTokenService,
    GoogleOAuthService,
    TotpService,
    JwtAuthGuard,
    RegisterUserHandler,
    LoginUserHandler,
  ],
  exports: [
    PasswordHasherService,
    JwtTokenService,
    GoogleOAuthService,
    TotpService,
    JwtAuthGuard,
  ],
})
export class AuthModule {}
