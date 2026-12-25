import { Injectable } from "@nestjs/common";
import * as crypto from "node:crypto";
import * as QRCode from "qrcode";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

@Injectable()
export class TotpService {
  public generateSecret(): string {
    const bytes = crypto.randomBytes(20);
    return this.base32Encode(bytes);
  }

  public generateOtpAuthUri(
    email: string,
    secret: string,
    issuer = "IntelliContracts",
  ): string {
    const encodedIssuer = encodeURIComponent(issuer);
    const encodedEmail = encodeURIComponent(email);
    return `otpauth://totp/${encodedIssuer}:${encodedEmail}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`;
  }

  public async generateQrCodeSvg(otpAuthUri: string): Promise<string> {
    return QRCode.toString(otpAuthUri, {
      type: "svg",
      margin: 1,
      color: {
        dark: "#000000",
        light: "#ffffff",
      },
    });
  }

  public generateTotp(secret: string, timestamp = Date.now()): string {
    const counter = Math.floor(timestamp / 1000 / 30);
    const counterBuffer = Buffer.alloc(8);
    counterBuffer.writeBigInt64BE(BigInt(counter));

    const key = this.base32Decode(secret);
    const hmac = crypto.createHmac("sha1", key).update(counterBuffer).digest();

    const offset = hmac[hmac.length - 1] & 0x0f;
    const binary =
      ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);

    const otp = binary % 1000000;
    return otp.toString().padStart(6, "0");
  }

  public verifyTotp(secret: string, code: string, windowSteps = 1): boolean {
    if (!/^\d{6}$/.test(code)) {
      return false;
    }

    const currentCounter = Math.floor(Date.now() / 1000 / 30);
    const codeBuffer = Buffer.from(code, "utf8");

    for (let i = -windowSteps; i <= windowSteps; i++) {
      const generated = this.generateTotpFromCounter(secret, currentCounter + i);
      const generatedBuffer = Buffer.from(generated, "utf8");

      if (
        codeBuffer.length === generatedBuffer.length &&
        crypto.timingSafeEqual(codeBuffer, generatedBuffer)
      ) {
        return true;
      }
    }

    return false;
  }

  private generateTotpFromCounter(secret: string, counter: number): string {
    const counterBuffer = Buffer.alloc(8);
    counterBuffer.writeBigInt64BE(BigInt(counter));

    const key = this.base32Decode(secret);
    const hmac = crypto.createHmac("sha1", key).update(counterBuffer).digest();

    const offset = hmac[hmac.length - 1] & 0x0f;
    const binary =
      ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);

    const otp = binary % 1000000;
    return otp.toString().padStart(6, "0");
  }

  private base32Encode(buffer: Buffer): string {
    let bits = "";
    for (let i = 0; i < buffer.length; i++) {
      bits += buffer[i].toString(2).padStart(8, "0");
    }

    let base32 = "";
    for (let i = 0; i < bits.length; i += 5) {
      const chunk = bits.substring(i, i + 5).padEnd(5, "0");
      base32 += BASE32_ALPHABET[parseInt(chunk, 2)];
    }

    return base32;
  }

  private base32Decode(base32: string): Buffer {
    let bits = "";
    const clean = base32.toUpperCase().replaceAll("=", "");

    for (let i = 0; i < clean.length; i++) {
      const val = BASE32_ALPHABET.indexOf(clean[i]);
      if (val === -1) {
        continue;
      }
      bits += val.toString(2).padStart(5, "0");
    }

    const bytes: number[] = [];
    for (let i = 0; i + 8 <= bits.length; i += 8) {
      bytes.push(parseInt(bits.substring(i, i + 8), 2));
    }

    return Buffer.from(bytes);
  }
}
