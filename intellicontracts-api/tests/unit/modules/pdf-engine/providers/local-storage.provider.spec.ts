import { describe, it, expect } from 'bun:test';
import { NotFoundException } from '@nestjs/common';
import { LocalStorageProvider } from '../../../../../src/modules/pdf-engine/providers/local-storage.provider';

describe('LocalStorageProvider', () => {
  it('must write file buffer to disk and retrieve it', async () => {
    const provider = new LocalStorageProvider();
    const testKey = 'test/mock-contract.pdf';
    const testBuffer = Buffer.from('PDF content for unit test');

    const key = await provider.uploadFile(testKey, testBuffer);
    expect(key).toBe(testKey);

    const retrieved = await provider.getFileBuffer(testKey);
    expect(retrieved.toString()).toBe('PDF content for unit test');

    const downloadUrl = await provider.getDownloadUrl(testKey);
    expect(downloadUrl).toContain('/api/v1/contracts/download/test/mock-contract.pdf');
  });

  it('must throw NotFoundException for non-existent file key', async () => {
    const provider = new LocalStorageProvider();
    await expect(provider.getFileBuffer('non-existent-key-12345.pdf')).rejects.toThrow(NotFoundException);
  });
});
