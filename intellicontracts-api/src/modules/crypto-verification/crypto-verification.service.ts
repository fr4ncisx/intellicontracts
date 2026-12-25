import { Injectable, BadRequestException } from "@nestjs/common";
import * as crypto from "node:crypto";

export type JwkPublicKey = crypto.JsonWebKey;

@Injectable()
export class CryptoVerificationService {
  hashPayload(canonicalPayload: string): string {
    return crypto
      .createHash("sha256")
      .update(canonicalPayload, "utf8")
      .digest("hex");
  }

  verifySignature(
    jwk: JwkPublicKey,
    signatureBase64: string,
    canonicalPayload: string,
  ): boolean {
    try {
      const publicKey = crypto.createPublicKey({
        key: jwk,
        format: "jwk",
      });

      const dataBuffer = Buffer.from(canonicalPayload, "utf8");
      const signatureBuffer = Buffer.from(signatureBase64, "base64");

      const verify = crypto.createVerify("SHA256");
      verify.update(dataBuffer);
      verify.end();

      return verify.verify(
        {
          key: publicKey,
          dsaEncoding: "ieee-p1363",
        },
        signatureBuffer,
      );
    } catch {
      throw new BadRequestException(
        "Cryptographic verification failed due to malformed input keys or signature",
      );
    }
  }

  verifyExpiration(expiresAtUtc: Date): void {
    const now = new Date();
    const deltaMs = now.getTime() - expiresAtUtc.getTime();

    if (deltaMs > 0) {
      throw new BadRequestException(
        `Contract expired. Deadline was ${expiresAtUtc.toISOString()} but current server time is ${now.toISOString()}`,
      );
    }
  }
}
