import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../../../../shared/prisma/prisma.service";
import { PasswordHasherService } from "../../infrastructure/password-hasher.service";
import { JwtTokenService } from "../../infrastructure/jwt-token.service";
import { AuthResponseDto } from "../../presentation/dto";

export class LoginUserCommand {
  constructor(
    public readonly email: string,
    public readonly password: string,
  ) {}
}

@CommandHandler(LoginUserCommand)
export class LoginUserHandler implements ICommandHandler<
  LoginUserCommand,
  AuthResponseDto
> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasherService,
    private readonly jwtTokenService: JwtTokenService,
  ) {}

  public async execute(command: LoginUserCommand): Promise<AuthResponseDto> {
    const normalizedEmail = command.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user?.passwordHash) {
      throw new UnauthorizedException("Invalid email or password credentials");
    }

    if (user.isDeleted) {
      throw new UnauthorizedException("Esta cuenta ha sido desactivada");
    }

    const isValid = await this.passwordHasher.verifyPassword(
      command.password,
      user.passwordHash,
    );
    if (!isValid) {
      throw new UnauthorizedException("Invalid email or password credentials");
    }

    if (user.isTwoFactorEnabled && user.twoFactorSecret) {
      const challengeToken = this.jwtTokenService.generateToken(
        {
          sub: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          scope: "2fa_challenge",
        },
        300,
      );

      return {
        requires2FA: true,
        challengeToken,
      };
    }

    const accessToken = this.jwtTokenService.generateToken({
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        isTwoFactorEnabled: Boolean(user.isTwoFactorEnabled),
        createdAt: user.createdAt.toISOString(),
      },
    };
  }
}
