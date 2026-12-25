import { describe, it, expect, jest } from 'bun:test';
import { PuppeteerPdfService } from '../../../../../src/modules/pdf-engine/providers/puppeteer-pdf.service';
import puppeteer from 'puppeteer';

describe('PuppeteerPdfService', () => {
  it('must compile HTML template, inject QR code and produce PDF buffer', async () => {
    const mockPdfBuffer = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
    const mockPage = {
      setContent: jest.fn(async (_html?: string, _opts?: unknown) => {}),
      pdf: jest.fn(async (_opts?: unknown) => mockPdfBuffer),
    };
    const mockBrowser = {
      newPage: jest.fn(async () => mockPage),
      close: jest.fn(async () => {}),
    };

    const launchSpy = jest
      .spyOn(puppeteer, 'launch')
      .mockResolvedValue(mockBrowser as unknown as import('puppeteer').Browser);

    const service = new PuppeteerPdfService();
    const result = await service.generateContractPdf({
      id: 'contract-123',
      title: 'DevOps Architecture Agreement',
      category: 'DEVOPS_INFRASTRUCTURE',
      canonicalHashSha256: 'f'.repeat(64),
      canonicalPayload: { title: 'DevOps Architecture Agreement' },
      parties: [
        {
          role: 'ISSUER_FREELANCER',
          legalName: 'Cloud Ninja LLC',
          email: 'ninja@cloud.com',
          taxIdentifier: 'US-999',
          publicKeyJwk: { kty: 'EC' },
        },
      ],
      signatures: [
        {
          partyRole: 'ISSUER_FREELANCER',
          signatureBase64: 'MEQCID123...',
          signedAtUtc: new Date(),
          ipHash: 'ip-hash-abc',
        },
      ],
      rfc3161Timestamp: new Date().toISOString(),
      verificationUrl: 'https://intellicontracts.com/verify/ffff',
    });

    expect(result).toBeInstanceOf(Buffer);
    expect(launchSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        headless: true,
        args: expect.arrayContaining(['--no-sandbox', '--disable-setuid-sandbox']),
      })
    );
    expect(mockPage.setContent).toHaveBeenCalledWith(
      expect.stringContaining('DevOps Architecture Agreement'),
      expect.any(Object)
    );
    expect(mockPage.pdf).toHaveBeenCalledWith(
      expect.objectContaining({
        format: 'A4',
        printBackground: true,
        displayHeaderFooter: true,
      })
    );
    await service.onModuleDestroy();
    expect(mockBrowser.close).toHaveBeenCalled();
  });
});
