import { IsEmail, IsString, MinLength, MaxLength, IsOptional, IsIn } from "class-validator";

export class RegisterDto {
  @IsEmail()
  @MaxLength(255)
  public readonly email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  public readonly password!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(255)
  public readonly fullName!: string;

  @IsOptional()
  @IsIn(["individual", "company"])
  public readonly accountType?: "individual" | "company";

  @IsOptional()
  @IsString()
  @MaxLength(100)
  public readonly country?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  public readonly state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  public readonly city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  public readonly phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  public readonly birthDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  public readonly companyName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  public readonly taxId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  public readonly legalRepresentative?: string;
}

