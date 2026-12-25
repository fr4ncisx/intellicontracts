import { JsonWebKeySecp256r1 } from "../types/canonical-contract.types";

export const SIGNATURE_VERIFIER_PORT = Symbol("SIGNATURE_VERIFIER_PORT");

export abstract class ISignatureVerifierPort {
  abstract verify(
    jwk: JsonWebKeySecp256r1,
    signatureBase64: string,
    canonicalPayloadString: string,
  ): boolean;
}
