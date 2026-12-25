export interface ZodIssueLike {
  readonly path: readonly PropertyKey[];
  readonly message: string;
}

export interface ZodErrorLike {
  readonly issues: readonly ZodIssueLike[];
}

export function formatZodErrors(error: ZodErrorLike): Record<string, string> {
  const fieldErrors: Record<string, string> = {};

  for (const issue of error.issues) {
    const pathKey =
      issue.path.length > 0
        ? issue.path
            .map((segment) =>
              typeof segment === "symbol"
                ? (segment.description ?? "symbol")
                : String(segment),
            )
            .join(".")
        : "root";

    if (!fieldErrors[pathKey]) {
      fieldErrors[pathKey] = issue.message;
    }
  }

  return fieldErrors;
}

export function safeValidate<T>(
  schema: {
    safeParse: (
      data: unknown,
    ) => { success: true; data: T } | { success: false; error: ZodErrorLike };
  },
  data: unknown,
):
  | { success: true; data: T }
  | { success: false; errors: Record<string, string> } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, errors: formatZodErrors(result.error) };
}
