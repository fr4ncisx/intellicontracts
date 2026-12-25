import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { ConflictException } from "@nestjs/common";
import { PrismaService } from "../../../../shared/prisma/prisma.service";
import { PasswordHasherService } from "../../infrastructure/password-hasher.service";
import { JwtTokenService } from "../../infrastructure/jwt-token.service";
import { AuthResponseDto } from "../../presentation/dto";

export class RegisterUserCommand {
  constructor(
    public readonly email: string,
    public readonly password: string,
    public readonly fullName: string,
    public readonly accountType?: "individual" | "company",
    public readonly country?: string,
    public readonly state?: string,
    public readonly city?: string,
    public readonly phone?: string,
    public readonly birthDate?: string,
    public readonly companyName?: string,
    public readonly taxId?: string,
    public readonly legalRepresentative?: string,
  ) {}
}

@CommandHandler(RegisterUserCommand)
export class RegisterUserHandler implements ICommandHandler<
  RegisterUserCommand,
  AuthResponseDto
> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasherService,
    private readonly jwtTokenService: JwtTokenService,
  ) {}

  public async execute(command: RegisterUserCommand): Promise<AuthResponseDto> {
    const normalizedEmail = command.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new ConflictException(
        "A user with this email address already exists",
      );
    }

    const passwordHash = await this.passwordHasher.hashPassword(
      command.password,
    );
    const user = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        fullName: command.fullName.trim(),
        accountType: command.accountType,
        country: command.country?.trim(),
        state: command.state?.trim(),
        city: command.city?.trim(),
        phone: command.phone?.trim(),
        birthDate: command.birthDate?.trim(),
        companyName: command.companyName?.trim(),
        taxId: command.taxId?.trim(),
        legalRepresentative: command.legalRepresentative?.trim(),
      },
    });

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
        createdAt: user.createdAt.toISOString(),
      },
    };
  }
}
