import { IsString, IsNotEmpty, Length, Matches } from "class-validator";

export class UnlockPublicContractDto {
  @IsString()
  @IsNotEmpty()
  @Length(6, 6, { message: "PIN must be exactly 6 characters." })
  @Matches(/^\d{6}$/, { message: "PIN must consist of 6 numeric digits." })
  pin!: string;
}
