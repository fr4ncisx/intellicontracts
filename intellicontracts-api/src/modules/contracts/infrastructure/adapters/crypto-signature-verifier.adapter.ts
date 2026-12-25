import { Injectable } from "@nestjs/common";
import { ISignatureVerifierPort } from "../../domain/ports/signature-verifier.port";
import { JsonWebKeySecp256r1 } from "../../domain/types/canonical-contract.types";
import { CryptoVerificationService } from "../../../crypto-verification/crypto-verification.service";

import type { JsonWebKey } from "node:crypto";

@Injectable()
export class CryptoSignatureVerifierAdapter implements ISignatureVerifierPort {
  constructor(private readonly cryptoService: CryptoVerificationService) {}

  verify(
    jwk: JsonWebKeySecp256r1,
    signatureBase64: string,
    canonicalPayloadString: string,
  ): boolean {
    return this.cryptoService.verifySignature(
      jwk as unknown as JsonWebKey,
      signatureBase64,
      canonicalPayloadString,
    );
  }
}
