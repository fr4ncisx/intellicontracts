import {
  IsString,
  IsNotEmpty,
  IsObject,
  IsDateString,
  IsOptional,
} from "class-validator";
import { JsonWebKeySecp256r1 } from "../../domain/types/canonical-contract.types";

export class PublishContractDto {
  @IsObject()
  @IsNotEmpty()
  freelancerPublicKeyJwk!: JsonWebKeySecp256r1;

  @IsString()
  @IsNotEmpty()
  signatureBase64!: string;

  @IsDateString()
  @IsNotEmpty()
  expiresAtUtc!: string;

  @IsString()
  @IsOptional()
  clientSignBaseUrl?: string;

  @IsString()
  @IsOptional()
  visualSignatureBase64?: string;

  @IsString()
  @IsOptional()
  visualSignatureHash?: string;
}
