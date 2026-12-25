import { Injectable, NotFoundException } from "@nestjs/common";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { IStorageProvider } from "../interfaces/storage-provider.interface";

@Injectable()
export class LocalStorageProvider implements IStorageProvider {
  private readonly storageBaseDir: string;

  constructor() {
    this.storageBaseDir = path.resolve(process.env.STORAGE_PATH ?? "./storage");
  }

  async uploadFile(key: string, buffer: Buffer): Promise<string> {
    const fullPath = this.resolveSafePath(key);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, buffer);
    return key;
  }

  async getDownloadUrl(key: string): Promise<string> {
    const appUrl = process.env.APP_URL ?? "http://localhost:3000";
    return `${appUrl}/api/v1/contracts/download/${key}`;
  }

  async getFileBuffer(key: string): Promise<Buffer> {
    const fullPath = this.resolveSafePath(key);
    try {
      return await fs.readFile(fullPath);
    } catch {
      throw new NotFoundException(`File ${key} not found in storage`);
    }
  }

  private resolveSafePath(key: string): string {
    const resolved = path.resolve(this.storageBaseDir, key);
    if (!resolved.startsWith(this.storageBaseDir)) {
      throw new NotFoundException(`File ${key} not found in storage`);
    }
    return resolved;
  }
}
