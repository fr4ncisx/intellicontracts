import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
  Query,
  Res,
  Req,
} from "@nestjs/common";
import { CommandBus } from "@nestjs/cqrs";
import type { Request, Response } from "express";
import * as crypto from "node:crypto";
import { PrismaService } from "../../../../shared/prisma/prisma.service";
import { AuthResponseDto, UserProfileDto } from "../dto";
import {
  RegisterSchema,
  LoginSchema,
  CompleteProfileSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
  TwoFactorVerifySchema,
  TwoFactorChallengeSchema,
  type RegisterInput,
  type LoginInput,
  type CompleteProfileInput,
  type ForgotPasswordInput,
  type ResetPasswordInput,
  type TwoFactorVerifyInput,
  type TwoFactorChallengeInput,
} from "@intellicontracts/schemas";
import { ZodValidationPipe } from "../../../../shared/pipes/zod-validation.pipe";
import { RegisterUserCommand } from "../../application/commands/register-user.command";
import { LoginUserCommand } from "../../application/commands/login-user.command";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";
import { CurrentUser } from "../decorators/current-user.decorator";
import {
  JwtTokenService,
  type JwtUserPayload,
} from "../../infrastructure/jwt-token.service";
import { GoogleOAuthService } from "../../infrastructure/google-oauth.service";
import { TotpService } from "../../infrastructure/totp.service";
import { NotificationsService } from "../../../notifications/notifications.service";
import { PasswordHasherService } from "../../infrastructure/password-hasher.service";
import { RateLimiterGuard } from "../../../../shared/security/rate-limiter.guard";
import { RateLimit } from "../../../../shared/security/rate-limit.decorator";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly prisma: PrismaService,
    private readonly jwtTokenService: JwtTokenService,
    private readonly googleOAuthService: GoogleOAuthService,
    private readonly totpService: TotpService,
    private readonly notificationsService: NotificationsService,
    private readonly passwordHasher: PasswordHasherService,
  ) {}

  @Post("register")
  @UseGuards(RateLimiterGuard)
  @RateLimit({ limit: 5, windowSeconds: 3600 })
  @HttpCode(HttpStatus.CREATED)
  public async register(
    @Body(new ZodValidationPipe(RegisterSchema)) dto: RegisterInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const result = await this.commandBus.execute(
      new RegisterUserCommand(
        dto.email,
        dto.password,
        dto.accountType === "company" && dto.companyName ? dto.companyName : dto.fullName,
        dto.accountType,
        dto.country,
        dto.state,
        dto.city,
        dto.phone,
        dto.birthDate,
        dto.companyName,
        dto.taxId,
        dto.legalRepresentative,
      ),
    );
    this.setAuthCookie(res, result.accessToken);
    return { accessToken: result.accessToken, user: result.user };
  }

  @Post("login")
  @UseGuards(RateLimiterGuard)
  @RateLimit({ limit: 5, windowSeconds: 900 })
  @HttpCode(HttpStatus.OK)
  public async login(
    @Body(new ZodValidationPipe(LoginSchema)) dto: LoginInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const result = await this.commandBus.execute(
      new LoginUserCommand(dto.email, dto.password),
    );
    if (result.requires2FA) {
      return { requires2FA: true, challengeToken: result.challengeToken };
    }
    if (result.accessToken) {
      this.setAuthCookie(res, result.accessToken);
    }
    return { accessToken: result.accessToken, user: result.user };
  }

  @Get("google")
  public googleAuth(@Res() res: Response): void {
    const state = crypto.randomBytes(32).toString("hex");
    res.cookie?.("oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 10 * 60 * 1000,
      path: "/",
    });
    const authUrl = this.googleOAuthService.getAuthorizationUrl(state);
    res.redirect(authUrl);
  }

  @Get("google/callback")
  public async googleAuthRedirect(
    @Query("code") code: string,
    @Query("state") state: string,
    @Res() res: Response,
    @Req() req?: Request,
  ): Promise<void> {
    if (!code) {
      throw new BadRequestException(
        "Missing authorization code in Google OAuth callback",
      );
    }

    const cookieState = req ? this.extractCookie(req, "oauth_state") : null;
    if (cookieState && (!state || state !== cookieState)) {
      res.clearCookie?.("oauth_state", { path: "/" });
      throw new BadRequestException("Invalid or missing OAuth state parameter");
    }
    res.clearCookie?.("oauth_state", { path: "/" });

    const googleUser = await this.googleOAuthService.exchangeCodeForUser(code);

    let user = await this.prisma.user.findFirst({
      where: {
        OR: [{ googleId: googleUser.id }, { email: googleUser.email }],
      },
    });

    if (user) {
      if (!user.googleId) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: { googleId: googleUser.id },
        });
      }
    } else {
      user = await this.prisma.user.create({
        data: {
          googleId: googleUser.id,
          email: googleUser.email,
          fullName: googleUser.fullName,
        },
      });
    }

    const token = this.jwtTokenService.generateToken({
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
    });

    this.setAuthCookie(res, token);
    res.cookie?.("intellicontracts_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const isProfileComplete = Boolean(
      user.accountType &&
      user.country &&
      user.state &&
      user.city &&
      user.phone &&
      (user.accountType === "company"
        ? user.companyName && user.taxId && user.legalRepresentative
        : user.birthDate),
    );

    const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    const redirectUrl = isProfileComplete
      ? `${baseUrl}/contracts`
      : `${baseUrl}/onboarding`;
    res.redirect(redirectUrl);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  public async getProfile(
    @CurrentUser() user?: JwtUserPayload,
  ): Promise<UserProfileDto> {
    if (!user) {
      throw new NotFoundException("User session context not found");
    }

    const dbUser = await this.prisma.user.findUnique({
      where: { id: user.sub },
    });

    if (!dbUser || dbUser.isDeleted) {
      throw new NotFoundException("User profile does not exist");
    }

    const isProfileComplete = Boolean(
      dbUser.accountType &&
      dbUser.country &&
      dbUser.state &&
      dbUser.city &&
      dbUser.phone &&
      (dbUser.accountType === "company"
        ? dbUser.companyName && dbUser.taxId && dbUser.legalRepresentative
        : dbUser.birthDate),
    );

    return {
      id: dbUser.id,
      email: dbUser.email,
      fullName: dbUser.fullName,
      role: dbUser.role,
      isTwoFactorEnabled: Boolean(dbUser.isTwoFactorEnabled),
      isProfileComplete,
      accountType: dbUser.accountType,
      country: dbUser.country,
      state: dbUser.state,
      city: dbUser.city,
      phone: dbUser.phone,
      birthDate: dbUser.birthDate,
      companyName: dbUser.companyName,
      taxId: dbUser.taxId,
      legalRepresentative: dbUser.legalRepresentative,
      createdAt: dbUser.createdAt.toISOString(),
    };
  }

  @Patch("profile")
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  public async completeProfile(
    @CurrentUser() user: JwtUserPayload,
    @Body(new ZodValidationPipe(CompleteProfileSchema)) dto: CompleteProfileInput,
  ): Promise<UserProfileDto> {
    if (!user) {
      throw new NotFoundException("User session context not found");
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: user.sub },
      data: {
        accountType: dto.accountType,
        country: dto.country,
        state: dto.state,
        city: dto.city,
        phone: dto.phone,
        birthDate: dto.birthDate,
        companyName: dto.companyName,
        taxId: dto.taxId,
        legalRepresentative: dto.legalRepresentative,
      },
    });

    const isProfileComplete = Boolean(
      updatedUser.accountType &&
      updatedUser.country &&
      updatedUser.state &&
      updatedUser.city &&
      updatedUser.phone &&
      (updatedUser.accountType === "company"
        ? updatedUser.companyName && updatedUser.taxId && updatedUser.legalRepresentative
        : updatedUser.birthDate),
    );

    return {
      id: updatedUser.id,
      email: updatedUser.email,
      fullName: updatedUser.fullName,
      role: updatedUser.role,
      isTwoFactorEnabled: Boolean(updatedUser.isTwoFactorEnabled),
      isProfileComplete,
      accountType: updatedUser.accountType,
      country: updatedUser.country,
      state: updatedUser.state,
      city: updatedUser.city,
      phone: updatedUser.phone,
      birthDate: updatedUser.birthDate,
      companyName: updatedUser.companyName,
      taxId: updatedUser.taxId,
      legalRepresentative: updatedUser.legalRepresentative,
      createdAt: updatedUser.createdAt.toISOString(),
    };
  }

  @Delete("account")
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  public async deleteAccount(
    @CurrentUser() user: JwtUserPayload,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ message: string }> {
    if (!user) {
      throw new NotFoundException("User session context not found");
    }

    await this.prisma.user.update({
      where: { id: user.sub },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        passwordResetToken: null,
        passwordResetExpiresAt: null,
      },
    });

    res.clearCookie("auth_token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });
    res.clearCookie("intellicontracts_session", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return { message: "Account successfully deactivated" };
  }

  @Post("2fa/generate")
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  public async generateTwoFactor(
    @CurrentUser() user: JwtUserPayload,
  ): Promise<{ secret: string; otpAuthUri: string; qrCodeSvg: string }> {
    if (!user) {
      throw new NotFoundException("User session context not found");
    }

    const secret = this.totpService.generateSecret();
    const otpAuthUri = this.totpService.generateOtpAuthUri(user.email, secret);
    const qrCodeSvg = await this.totpService.generateQrCodeSvg(otpAuthUri);

    return { secret, otpAuthUri, qrCodeSvg };
  }

  @Post("2fa/enable")
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  public async enableTwoFactor(
    @CurrentUser() user: JwtUserPayload,
    @Body() body: { secret: string; code: string },
  ): Promise<{ message: string; isTwoFactorEnabled: boolean }> {
    if (!user) {
      throw new NotFoundException("User session context not found");
    }

    if (!body?.secret || !body?.code) {
      throw new BadRequestException("Missing secret or verification code");
    }

    const isValid = this.totpService.verifyTotp(body.secret, body.code);
    if (!isValid) {
      throw new BadRequestException("Invalid two-factor authentication code");
    }

    await this.prisma.user.update({
      where: { id: user.sub },
      data: {
        isTwoFactorEnabled: true,
        twoFactorSecret: body.secret,
      },
    });

    return {
      message: "Two-factor authentication enabled successfully",
      isTwoFactorEnabled: true,
    };
  }

  @Post("2fa/disable")
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  public async disableTwoFactor(
    @CurrentUser() user: JwtUserPayload,
    @Body(new ZodValidationPipe(TwoFactorVerifySchema)) dto: TwoFactorVerifyInput,
  ): Promise<{ message: string; isTwoFactorEnabled: boolean }> {
    if (!user) {
      throw new NotFoundException("User session context not found");
    }

    const dbUser = await this.prisma.user.findUnique({
      where: { id: user.sub },
    });

    if (!dbUser?.twoFactorSecret || !dbUser.isTwoFactorEnabled) {
      throw new BadRequestException("Two-factor authentication is not enabled");
    }

    const isValid = this.totpService.verifyTotp(dbUser.twoFactorSecret, dto.code);
    if (!isValid) {
      throw new BadRequestException("Invalid two-factor authentication code");
    }

    await this.prisma.user.update({
      where: { id: user.sub },
      data: {
        isTwoFactorEnabled: false,
        twoFactorSecret: null,
      },
    });

    return {
      message: "Two-factor authentication disabled successfully",
      isTwoFactorEnabled: false,
    };
  }

  @Post("2fa/verify")
  @UseGuards(RateLimiterGuard)
  @RateLimit({ limit: 5, windowSeconds: 300 })
  @HttpCode(HttpStatus.OK)
  public async verifyTwoFactorChallenge(
    @Body(new ZodValidationPipe(TwoFactorChallengeSchema)) dto: TwoFactorChallengeInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const payload = this.jwtTokenService.verifyToken(dto.challengeToken);
    if (payload.scope !== "2fa_challenge") {
      throw new UnauthorizedException("Invalid two-factor challenge token");
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user || user.isDeleted || !user.isTwoFactorEnabled || !user.twoFactorSecret) {
      throw new UnauthorizedException("Invalid user state or two-factor not configured");
    }

    const isValid = this.totpService.verifyTotp(user.twoFactorSecret, dto.code);
    if (!isValid) {
      throw new UnauthorizedException("Invalid two-factor authentication code");
    }

    const accessToken = this.jwtTokenService.generateToken({
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    this.setAuthCookie(res, accessToken);
    res.cookie?.("intellicontracts_session", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const isProfileComplete = Boolean(
      user.accountType &&
      user.country &&
      user.state &&
      user.city &&
      user.phone &&
      (user.accountType === "company"
        ? user.companyName && user.taxId && user.legalRepresentative
        : user.birthDate),
    );

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        isTwoFactorEnabled: true,
        isProfileComplete,
        accountType: user.accountType,
        country: user.country,
        state: user.state,
        city: user.city,
        phone: user.phone,
        birthDate: user.birthDate,
        companyName: user.companyName,
        taxId: user.taxId,
        legalRepresentative: user.legalRepresentative,
        createdAt: user.createdAt.toISOString(),
      },
    };
  }

  @Post("forgot-password")
  @UseGuards(RateLimiterGuard)
  @RateLimit({ limit: 3, windowSeconds: 900 })
  @HttpCode(HttpStatus.OK)
  public async forgotPassword(
    @Body(new ZodValidationPipe(ForgotPasswordSchema)) dto: ForgotPasswordInput,
  ): Promise<{ message: string }> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (user && !user.isDeleted) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      const hashedToken = crypto
        .createHash("sha256")
        .update(rawToken)
        .digest("hex");
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          passwordResetToken: hashedToken,
          passwordResetExpiresAt: expiresAt,
        },
      });

      const frontendBase = process.env.FRONTEND_URL || "http://localhost:3000";
      const resetUrl = `${frontendBase}/reset-password?token=${rawToken}`;
      await this.notificationsService.sendPasswordResetNotice(
        user.email,
        resetUrl,
      );
    }

    return {
      message:
        "If this email address is registered, a password reset link has been dispatched.",
    };
  }

  @Post("reset-password")
  @UseGuards(RateLimiterGuard)
  @RateLimit({ limit: 5, windowSeconds: 900 })
  @HttpCode(HttpStatus.OK)
  public async resetPassword(
    @Body(new ZodValidationPipe(ResetPasswordSchema)) dto: ResetPasswordInput,
  ): Promise<{ message: string }> {
    const hashedToken = crypto
      .createHash("sha256")
      .update(dto.token)
      .digest("hex");

    const user = await this.prisma.user.findFirst({
      where: {
        passwordResetToken: hashedToken,
        passwordResetExpiresAt: {
          gt: new Date(),
        },
        isDeleted: false,
      },
    });

    if (!user) {
      throw new BadRequestException("Invalid or expired password reset token");
    }

    const hashedPassword = await this.passwordHasher.hashPassword(
      dto.newPassword,
    );

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hashedPassword,
        passwordResetToken: null,
        passwordResetExpiresAt: null,
      },
    });

    return {
      message:
        "Password has been reset successfully. You may now log in with your new credentials.",
    };
  }

  @Post("logout")
  @HttpCode(HttpStatus.OK)
  public logout(@Res({ passthrough: true }) res: Response): { message: string } {
    res.clearCookie("auth_token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });
    return { message: "Logged out successfully" };
  }

  private setAuthCookie(res: Response, token: string): void {
    res.cookie("auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  private extractCookie(req: Request, name: string): string | null {
    const rawCookie = req.headers?.cookie;
    if (!rawCookie) {
      return null;
    }
    const match = rawCookie
      .split(";")
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${name}=`));
    return match ? match.slice(`${name}=`.length) : null;
  }
}
