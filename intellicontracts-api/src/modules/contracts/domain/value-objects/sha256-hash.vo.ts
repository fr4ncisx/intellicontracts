import { DomainException } from "../exceptions/domain.exception";

export class InvalidSha256HashException extends DomainException {
  constructor() {
    super(
      "Invalid SHA-256 hash format. Must be exactly 64 hexadecimal characters.",
      "INVALID_SHA256_HASH",
    );
  }
}

export class Sha256Hash {
  private static readonly HEX_64_PATTERN = /^[a-fA-F0-9]{64}$/;

  constructor(public readonly value: string) {
    if (
      typeof value !== "string" ||
      value.length !== 64 ||
      !Sha256Hash.HEX_64_PATTERN.test(value)
    ) {
      throw new InvalidSha256HashException();
    }
  }

  public static create(value: string): Sha256Hash {
    return new Sha256Hash(value);
  }

  public equals(other: Sha256Hash): boolean {
    return this.value.toLowerCase() === other.value.toLowerCase();
  }

  public toString(): string {
    return this.value.toLowerCase();
  }
}
