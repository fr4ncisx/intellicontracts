import {
  PipeTransform,
  Injectable,
  ArgumentMetadata,
  BadRequestException,
} from "@nestjs/common";
export interface ValidationErrorDetail {
  readonly field: string;
  readonly message: string;
  readonly code: string;
}

export interface FormattedValidationError {
  readonly statusCode: number;
  readonly error: string;
  readonly message: string;
  readonly errors: readonly ValidationErrorDetail[];
}

export interface ZodParsable<T> {
  safeParse(data: unknown):
    | { success: true; data: T }
    | {
        success: false;
        error: {
          issues: readonly {
            path: readonly PropertyKey[];
            message: string;
            code?: string;
          }[];
        };
      };
}

@Injectable()
export class ZodValidationPipe<TOutput = unknown> implements PipeTransform {
  public constructor(private readonly schema: ZodParsable<TOutput>) {}

  public transform(value: unknown, _metadata: ArgumentMetadata): TOutput {
    const parseResult = this.schema.safeParse(value);

    if (!parseResult.success) {
      const formattedErrors: ValidationErrorDetail[] =
        parseResult.error.issues.map((issue) => ({
          field:
            issue.path.length > 0
              ? issue.path
                  .map((segment) =>
                    typeof segment === "symbol"
                      ? (segment.description ?? "symbol")
                      : String(segment),
                  )
                  .join(".")
              : "root",
          message: issue.message,
          code: typeof issue.code === "string" ? issue.code : "invalid",
        }));

      const errorPayload: FormattedValidationError = {
        statusCode: 400,
        error: "Bad Request",
        message: "Validation failed",
        errors: formattedErrors,
      };

      throw new BadRequestException(errorPayload);
    }

    return parseResult.data;
  }
}
