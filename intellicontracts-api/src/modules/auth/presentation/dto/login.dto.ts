import { IsEmail, IsString, MinLength, MaxLength } from "class-validator";

export class LoginDto {
  @IsEmail()
  @MaxLength(255)
  public readonly email!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  public readonly password!: string;
}
