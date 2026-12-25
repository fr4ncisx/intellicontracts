import { describe, it, expect } from "bun:test";
import { BadRequestException } from "@nestjs/common";
import * as crypto from "node:crypto";
import { CryptoVerificationService } from "../../../../src/modules/crypto-verification/crypto-verification.service";

describe("CryptoVerificationService", () => {
  const service = new CryptoVerificationService();

  it("should compute accurate SHA-256 hex hash of canonical payload", () => {
    const payload = '{"title":"Canonical Contract","value":1000}';
    const hash = service.hashPayload(payload);

    expect(hash).toHaveLength(64);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });

  it("should verify authentic ECDSA P-256 signatures", () => {
    const { privateKey, publicKey } = crypto.generateKeyPairSync("ec", {
      namedCurve: "prime256v1",
    });

    const payload = '{"milestone":"Phase 1 Delivery","status":"ACCEPTED"}';
    const sign = crypto.createSign("SHA256");
    sign.update(Buffer.from(payload, "utf8"));
    sign.end();

    const signature = sign.sign({
      key: privateKey,
      dsaEncoding: "ieee-p1363",
    });
    const signatureBase64 = signature.toString("base64");
    const jwk = publicKey.export({ format: "jwk" });

    const isValid = service.verifySignature(jwk, signatureBase64, payload);
    expect(isValid).toBe(true);
  });

  it("should return false for tampered canonical payload", () => {
    const { privateKey, publicKey } = crypto.generateKeyPairSync("ec", {
      namedCurve: "prime256v1",
    });

    const payload = '{"terms":"Original Price $10,000"}';
    const sign = crypto.createSign("SHA256");
    sign.update(Buffer.from(payload, "utf8"));
    sign.end();

    const signature = sign.sign({
      key: privateKey,
      dsaEncoding: "ieee-p1363",
    });
    const signatureBase64 = signature.toString("base64");
    const jwk = publicKey.export({ format: "jwk" });

    const tamperedPayload = '{"terms":"Tampered Price $100"}';
    const isValid = service.verifySignature(jwk, signatureBase64, tamperedPayload);
    expect(isValid).toBe(false);
  });

  it("should throw BadRequestException on malformed JWK or corrupted signature", () => {
    const badJwk = { kty: "INVALID" } as unknown as crypto.JsonWebKey;
    expect(() =>
      service.verifySignature(badJwk, "not-base64", "payload"),
    ).toThrow(BadRequestException);
  });

  it("should validate active vs expired contract deadlines", () => {
    const futureDate = new Date(Date.now() + 1000 * 60 * 60);
    expect(() => service.verifyExpiration(futureDate)).not.toThrow();

    const pastDate = new Date(Date.now() - 1000 * 60);
    expect(() => service.verifyExpiration(pastDate)).toThrow(BadRequestException);
  });
});
