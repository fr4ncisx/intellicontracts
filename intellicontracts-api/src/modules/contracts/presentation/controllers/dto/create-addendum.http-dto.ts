import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsArray,
  ValidateNested,
  Min,
  IsIn,
  Length,
  Matches,
} from "class-validator";
import { Type } from "class-transformer";
import {
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
} from "../../../domain/value-objects/money.vo";

export class AddendumMilestoneDto {
  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsNumber()
  @Min(0)
  amountCents!: number;

  @IsString()
  @IsIn(SUPPORTED_CURRENCIES)
  currency!: string;
}

export class CreateAddendumDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  scopeDescription!: string;

  @IsNumber()
  @Min(0)
  additionalBudget!: number;

  @IsString()
  @IsIn(SUPPORTED_CURRENCIES, {
    message: "Currency must be a supported ISO-4217 code.",
  })
  currency!: SupportedCurrency;

  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/, { message: "PIN must consist of 6 numeric digits." })
  verificationPin!: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddendumMilestoneDto)
  milestones?: AddendumMilestoneDto[];
}
