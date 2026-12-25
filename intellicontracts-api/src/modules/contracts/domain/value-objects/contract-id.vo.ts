import { DomainException } from "../exceptions/domain.exception";

export class InvalidContractIdException extends DomainException {
  constructor(id: string) {
    super(
      `Invalid contract ID format: ${id}. Must be a valid RFC 4122 UUID v4.`,
      "INVALID_CONTRACT_ID",
    );
  }
}

export class ContractId {
  private static readonly UUID_V4_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  constructor(public readonly value: string) {
    if (
      typeof value !== "string" ||
      value.length !== 36 ||
      !ContractId.UUID_V4_PATTERN.test(value)
    ) {
      throw new InvalidContractIdException(value);
    }
  }

  public static create(value: string): ContractId {
    return new ContractId(value);
  }

  public equals(other: ContractId): boolean {
    return this.value.toLowerCase() === other.value.toLowerCase();
  }

  public toString(): string {
    return this.value;
  }
}
