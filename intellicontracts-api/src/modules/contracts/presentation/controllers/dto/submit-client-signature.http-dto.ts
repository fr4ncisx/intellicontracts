import {
  IsString,
  IsNotEmpty,
  IsObject,
  Length,
  Matches,
} from "class-validator";
import { JsonWebKeySecp256r1 } from "../../../domain/types/canonical-contract.types";

export class SubmitClientSignatureDto {
  @IsString()
  @IsNotEmpty()
  @Length(6, 6, { message: "PIN must be exactly 6 characters." })
  @Matches(/^\d{6}$/, { message: "PIN must consist of 6 numeric digits." })
  pin!: string;

  @IsObject()
  @IsNotEmpty()
  publicKeyJwk!: JsonWebKeySecp256r1;

  @IsString()
  @IsNotEmpty()
  signatureBase64!: string;
}
