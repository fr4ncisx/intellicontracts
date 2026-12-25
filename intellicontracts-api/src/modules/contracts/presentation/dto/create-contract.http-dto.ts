import {
  IsString,
  IsNotEmpty,
  IsEmail,
  IsArray,
  ValidateNested,
  IsNumber,
  Min,
  IsIn,
  IsBoolean,
  IsOptional,
} from "class-validator";
import { Type } from "class-transformer";
import {
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
} from "../../domain/value-objects/money.vo";

export class MilestoneCreationDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsString()
  @IsNotEmpty()
  deliverableCriteria!: string;

  @IsNumber()
  @Min(0)
  amountCents!: number;

  @IsString()
  @IsIn(SUPPORTED_CURRENCIES)
  currency!: string;

  @IsOptional()
  estimatedDueDateUtc?: Date;
}

export class ContractTermsDto {
  @IsBoolean()
  ipOwnershipHoldback!: boolean;

  @IsBoolean()
  scopeCreepProtection!: boolean;

  @IsNumber()
  @Min(1)
  feedbackTimeoutHours!: number;

  @IsOptional()
  @IsString()
  visualSignatureHash?: string;
}

export class CreateContractDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  category!: string;

  @IsEmail()
  freelancerEmail!: string;

  @IsString()
  @IsNotEmpty()
  freelancerName!: string;

  @IsEmail()
  clientEmail!: string;

  @IsString()
  @IsNotEmpty()
  clientName!: string;

  @IsString()
  @IsNotEmpty()
  clientTaxId!: string;

  @IsString()
  @IsIn(SUPPORTED_CURRENCIES)
  currency!: SupportedCurrency;

  @ValidateNested()
  @Type(() => ContractTermsDto)
  terms!: ContractTermsDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MilestoneCreationDto)
  milestones!: MilestoneCreationDto[];
}
