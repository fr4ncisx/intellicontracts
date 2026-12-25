export function canonicalize(data: unknown): string {
  if (data === null) {
    return "null";
  }

  if (data instanceof Date) {
    return JSON.stringify(data.toISOString());
  }

  if (typeof data !== "object") {
    return canonicalizePrimitive(data);
  }

  if (Array.isArray(data)) {
    return canonicalizeArray(data);
  }

  return canonicalizeObject(data as Record<string, unknown>);
}

function canonicalizePrimitive(data: unknown): string {
  if (data === null) {
    return "null";
  }

  if (typeof data === "string" || typeof data === "boolean") {
    return JSON.stringify(data);
  }

  if (typeof data === "number") {
    if (Number.isNaN(data) || !Number.isFinite(data)) {
      throw new TypeError("NaN and Infinity are not allowed in JSON");
    }
    return JSON.stringify(data);
  }

  throw new TypeError(`Unsupported type for canonicalization: ${typeof data}`);
}

function canonicalizeArray(data: readonly unknown[]): string {
  let result = "[";
  for (let i = 0; i < data.length; i++) {
    if (i > 0) result += ",";
    result += data[i] === undefined ? "null" : canonicalize(data[i]);
  }
  return `${result}]`;
}

function compareUtf16CodeUnits(firstKey: string, secondKey: string): number {
  if (firstKey < secondKey) {
    return -1;
  }
  if (firstKey > secondKey) {
    return 1;
  }
  return 0;
}

function canonicalizeObject(data: Record<string, unknown>): string {
  const keys = Object.keys(data).sort(compareUtf16CodeUnits);

  let result = "{";
  let first = true;

  for (const key of keys) {
    if (data[key] !== undefined) {
      if (!first) result += ",";
      result += `${JSON.stringify(key)}:${canonicalize(data[key])}`;
      first = false;
    }
  }

  return `${result}}`;
}
