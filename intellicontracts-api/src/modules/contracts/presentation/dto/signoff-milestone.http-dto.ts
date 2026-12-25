import { IsString, IsNotEmpty } from "class-validator";

export class SignOffMilestoneDto {
  @IsString()
  @IsNotEmpty()
  clientSignatureBase64!: string;
}
