import { Injectable, NotFoundException } from "@nestjs/common";
import type { S3Client } from "@aws-sdk/client-s3";
import { IStorageProvider } from "../interfaces/storage-provider.interface";

@Injectable()
export class S3StorageProvider implements IStorageProvider {
  private client: S3Client | null = null;
  private readonly bucket: string;

  constructor() {
    this.bucket = process.env.AWS_S3_BUCKET ?? "intellicontracts-vault";
  }

  private async getClient(): Promise<S3Client> {
    if (this.client) {
      return this.client;
    }
    const { S3Client: S3ClientCtor } = await import("@aws-sdk/client-s3");
    this.client = new S3ClientCtor({
      region: process.env.AWS_REGION ?? "us-east-1",
      endpoint: process.env.AWS_ENDPOINT,
      forcePathStyle: process.env.AWS_S3_FORCE_PATH_STYLE === "true",
      ...(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
        ? {
            credentials: {
              accessKeyId: process.env.AWS_ACCESS_KEY_ID,
              secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
            },
          }
        : {}),
    });
    return this.client;
  }

  async uploadFile(
    key: string,
    buffer: Buffer,
    mimeType: string,
  ): Promise<string> {
    const [client, { PutObjectCommand }] = await Promise.all([
      this.getClient(),
      import("@aws-sdk/client-s3"),
    ]);

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
      ...(process.env.AWS_S3_SSE
        ? {
            ServerSideEncryption: process.env.AWS_S3_SSE as
              "AES256" | "aws:kms",
          }
        : {}),
    });

    await client.send(command);
    return key;
  }

  async getDownloadUrl(key: string, expiresInSeconds: number): Promise<string> {
    const [client, { GetObjectCommand }, { getSignedUrl }] = await Promise.all([
      this.getClient(),
      import("@aws-sdk/client-s3"),
      import("@aws-sdk/s3-request-presigner"),
    ]);

    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
  }

  async getFileBuffer(key: string): Promise<Buffer> {
    const [client, { GetObjectCommand }] = await Promise.all([
      this.getClient(),
      import("@aws-sdk/client-s3"),
    ]);

    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    try {
      const response = await client.send(command);
      if (!response.Body) {
        throw new NotFoundException(`File ${key} is empty or not found in S3`);
      }
      const byteArray = await response.Body.transformToByteArray();
      return Buffer.from(byteArray);
    } catch {
      throw new NotFoundException(`File ${key} not found in S3 bucket`);
    }
  }
}
