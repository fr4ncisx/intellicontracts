import { Injectable, UnauthorizedException } from "@nestjs/common";
import * as crypto from "node:crypto";

export interface JwtUserPayload {
  readonly sub: string;
  readonly email: string;
  readonly fullName: string;
  readonly role?: "USER" | "ADMIN";
  readonly scope?: string;
  readonly exp?: number;
  readonly iat?: number;
}

@Injectable()
export class JwtTokenService {
  private readonly secretKey: string;
  private readonly defaultTtlSeconds = 604800;

  constructor() {
    const secret = process.env.JWT_SECRET;
    if (
      process.env.NODE_ENV === "production" &&
      (!secret || secret.length < 32)
    ) {
      throw new Error(
        "JWT_SECRET environment variable must be set with at least 32 characters in production",
      );
    }
    this.secretKey =
      secret || "dev-testing-jwt-secret-do-not-use-in-production-32-chars";
  }

  public generateToken(
    payload: Omit<JwtUserPayload, "exp" | "iat">,
    ttlSeconds = this.defaultTtlSeconds,
  ): string {
    const iat = Math.floor(Date.now() / 1000);
    const exp = iat + ttlSeconds;
    const fullPayload: JwtUserPayload = { ...payload, iat, exp };

    const header = this.base64UrlEncode(
      JSON.stringify({ alg: "HS256", typ: "JWT" }),
    );
    const encodedPayload = this.base64UrlEncode(JSON.stringify(fullPayload));
    const signature = this.signHmacSha256(`${header}.${encodedPayload}`);

    return `${header}.${encodedPayload}.${signature}`;
  }

  public verifyToken(token: string): JwtUserPayload {
    const parts = token.split(".");
    if (parts.length !== 3) {
      throw new UnauthorizedException(
        "Malformed authentication token structure",
      );
    }

    const [header, payload, signature] = parts;
    const expectedSignature = this.signHmacSha256(`${header}.${payload}`);

    const signatureBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(expectedSignature, "utf8");

    if (
      signatureBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(signatureBuf, expectedBuf)
    ) {
      throw new UnauthorizedException(
        "Cryptographic token signature verification failed",
      );
    }

    const decodedPayload = JSON.parse(
      this.base64UrlDecode(payload),
    ) as JwtUserPayload;
    const currentTime = Math.floor(Date.now() / 1000);

    if (decodedPayload.exp && decodedPayload.exp < currentTime) {
      throw new UnauthorizedException("Authentication token has expired");
    }

    return decodedPayload;
  }

  private signHmacSha256(data: string): string {
    return crypto
      .createHmac("sha256", this.secretKey)
      .update(data)
      .digest("base64url");
  }

  private base64UrlEncode(value: string): string {
    return Buffer.from(value, "utf8").toString("base64url");
  }

  private base64UrlDecode(value: string): string {
    return Buffer.from(value, "base64url").toString("utf8");
  }
}
