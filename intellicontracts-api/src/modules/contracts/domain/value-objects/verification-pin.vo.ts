import { createHash, timingSafeEqual } from "node:crypto";
import { DomainException } from "../exceptions/domain.exception";
import { InvalidPinException } from "../exceptions/contract.exceptions";

export class InvalidVerificationPinFormatException extends DomainException {
  constructor(message = "Verification PIN must be exactly 6 numeric digits.") {
    super(message, "INVALID_PIN_FORMAT");
  }
}

export class VerificationPin {
  public readonly rawPin?: string;

  constructor(
    public readonly hashValue: string,
    rawPin?: string,
  ) {
    this.rawPin = rawPin;
  }

  public static isValidPinFormat(rawPin: unknown): rawPin is string {
    if (typeof rawPin !== "string" || rawPin.length !== 6) {
      return false;
    }
    for (let i = 0; i < 6; i++) {
      const code = rawPin.charCodeAt(i);
      if (code < 48 || code > 57) {
        return false;
      }
    }
    return true;
  }

  public static assertValidFormat(rawPin: string): void {
    if (!this.isValidPinFormat(rawPin)) {
      throw new InvalidVerificationPinFormatException();
    }
  }

  public static fromHash(hash: string): VerificationPin {
    return new VerificationPin(hash);
  }

  public static createFromRaw(rawPin: string): VerificationPin {
    this.assertValidFormat(rawPin);
    const hash = createHash("sha256").update(rawPin, "utf8").digest("hex");
    return new VerificationPin(hash, rawPin);
  }

  public verify(rawPin: string): boolean {
    if (!VerificationPin.isValidPinFormat(rawPin)) {
      return false;
    }

    const rawPinHash = createHash("sha256")
      .update(rawPin, "utf8")
      .digest("hex");
    const thisBuffer = Buffer.from(this.hashValue, "utf8");
    const otherBuffer = Buffer.from(rawPinHash, "utf8");

    if (thisBuffer.length !== otherBuffer.length) {
      return false;
    }

    const isValid = timingSafeEqual(thisBuffer, otherBuffer);
    if (!isValid) {
      throw new InvalidPinException();
    }

    return true;
  }
}
