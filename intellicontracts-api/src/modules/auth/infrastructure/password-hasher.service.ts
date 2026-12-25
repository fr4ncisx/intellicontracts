import { Injectable } from "@nestjs/common";
import * as crypto from "node:crypto";

@Injectable()
export class PasswordHasherService {
  private readonly keyLength = 64;

  public async hashPassword(password: string): Promise<string> {
    const salt = crypto.randomBytes(16).toString("hex");
    const derivedKey = await this.deriveKey(password, salt);
    return `${salt}:${derivedKey.toString("hex")}`;
  }

  public async verifyPassword(
    password: string,
    combinedHash: string,
  ): Promise<boolean> {
    const parts = combinedHash.split(":");
    if (parts.length !== 2) {
      return false;
    }
    const [salt, storedHash] = parts;
    const derivedKey = await this.deriveKey(password, salt);
    const storedBuffer = Buffer.from(storedHash, "hex");
    if (derivedKey.length !== storedBuffer.length) {
      return false;
    }
    return crypto.timingSafeEqual(derivedKey, storedBuffer);
  }

  private deriveKey(password: string, salt: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      crypto.scrypt(
        password,
        salt,
        this.keyLength,
        { N: 16384, r: 8, p: 1 },
        (err, derivedKey) => {
          if (err) {
            reject(err);
            return;
          }
          resolve(derivedKey);
        },
      );
    });
  }
}
