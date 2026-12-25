export interface IStorageProvider {
  uploadFile(key: string, buffer: Buffer, mimeType: string): Promise<string>;
  getDownloadUrl(key: string, expiresInSeconds: number): Promise<string>;
  getFileBuffer(key: string): Promise<Buffer>;
}
