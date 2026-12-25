import { describe, it, expect, beforeEach, jest } from 'bun:test';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import * as crypto from 'node:crypto';
import { PdfEngineService } from '../../../../src/modules/pdf-engine/pdf-engine.service';
import { PrismaService } from '../../../../src/shared/prisma/prisma.service';
import type { IPdfGenerator } from '../../../../src/modules/pdf-engine/interfaces/pdf-generator.interface';
import type { IStorageProvider } from '../../../../src/modules/pdf-engine/interfaces/storage-provider.interface';
import type { IRfc3161Provider } from '../../../../src/modules/pdf-engine/interfaces/rfc3161-provider.interface';

interface MockPrisma {
  contract: {
    findUnique: jest.Mock;
    update: jest.Mock;
  };
}

interface MockPdfGenerator {
  generateContractPdf: jest.Mock;
  generateIpReleaseCertificatePdf: jest.Mock;
}

interface MockStorageProvider {
  uploadFile: jest.Mock;
  getDownloadUrl: jest.Mock;
  getFileBuffer: jest.Mock;
}

interface MockRfc3161Provider {
  requestTimestamp: jest.Mock;
}

describe('PdfEngineService', () => {
  let service: PdfEngineService;
  let mockPrisma: MockPrisma;
  let mockPdfGenerator: MockPdfGenerator;
  let mockStorageProvider: MockStorageProvider;
  let mockRfc3161Provider: MockRfc3161Provider;

  const mockContract = {
    id: 'contract-uuid-1',
    title: 'Senior TypeScript Architecture',
    category: 'SOFTWARE_DEVELOPMENT',
    canonicalHashSha256: 'c'.repeat(64),
    canonicalPayload: { title: 'Senior TypeScript Architecture' },
    verificationPinHash: 'hashed-pin',
    pdfStorageKey: null,
    pdfBinarySha256: null,
    rfc3161Token: null,
    parties: [
      {
        id: 'p-1',
        role: 'ISSUER_FREELANCER',
        legalName: 'Freelancer Corp',
        email: 'dev@corp.com',
        taxIdentifier: 'US-12345',
        publicKeyJwk: { kty: 'EC' },
        signature: {
          signatureBase64: 'MEQCIA123...',
          signedAtUtc: new Date(),
          ipHash: 'ip-hash-1',
        },
      },
    ],
  };

  const dummyPdfBuffer = Buffer.from('%PDF-1.4 Mock Binary PDF Content');
  const dummyToken = Buffer.from('mock-rfc3161-der-token');

  beforeEach(() => {
    mockPrisma = {
      contract: {
        findUnique: jest.fn(async () => mockContract),
        update: jest.fn(async (args: unknown) => args),
      },
    };

    mockPdfGenerator = {
      generateContractPdf: jest.fn(async () => dummyPdfBuffer),
      generateIpReleaseCertificatePdf: jest.fn(async () => dummyPdfBuffer),
    };

    mockStorageProvider = {
      uploadFile: jest.fn(async (key: unknown) => key),
      getDownloadUrl: jest.fn(async (key: unknown) => `https://vault.intellicontracts.com/${key}`),
      getFileBuffer: jest.fn(async () => dummyPdfBuffer),
    };

    mockRfc3161Provider = {
      requestTimestamp: jest.fn(async () => ({
        token: dummyToken,
        timestampUtc: new Date(),
        authorityName: 'Mock TSA',
      })),
    };

    service = new PdfEngineService(
      mockPrisma as unknown as PrismaService,
      mockPdfGenerator as unknown as IPdfGenerator,
      mockStorageProvider as unknown as IStorageProvider,
      mockRfc3161Provider as unknown as IRfc3161Provider
    );
  });

  it('must compile PDF, query TSA, compute SHA-256 and store file in vault', async () => {
    const result = await service.generateAndStorePdf('contract-uuid-1');

    const expectedSha256 = crypto.createHash('sha256').update(dummyPdfBuffer).digest('hex');

    expect(result.pdfBinarySha256).toBe(expectedSha256);
    expect(result.pdfStorageKey).toBe(`contracts/contract-uuid-1/${expectedSha256}.pdf`);

    expect(mockPdfGenerator.generateContractPdf).toHaveBeenCalled();
    expect(mockRfc3161Provider.requestTimestamp).toHaveBeenCalledWith('c'.repeat(64));
    expect(mockStorageProvider.uploadFile).toHaveBeenCalledWith(
      `contracts/contract-uuid-1/${expectedSha256}.pdf`,
      dummyPdfBuffer,
      'application/pdf'
    );
    expect(mockPrisma.contract.update).toHaveBeenCalledWith({
      where: { id: 'contract-uuid-1' },
      data: {
        pdfStorageKey: `contracts/contract-uuid-1/${expectedSha256}.pdf`,
        pdfBinarySha256: expectedSha256,
        rfc3161Token: dummyToken,
      },
    });
  });

  it('must throw NotFoundException if contract does not exist', async () => {
    mockPrisma.contract.findUnique = jest.fn(async () => null);

    await expect(service.generateAndStorePdf('missing-id')).rejects.toThrow(NotFoundException);
  });

  it('must throw NotFoundException when requesting download URL for contract without PDF', async () => {
    await expect(service.getPdfDownloadUrl('contract-uuid-1')).rejects.toThrow(NotFoundException);
  });

  it('must return download URL when PDF storage key exists', async () => {
    mockPrisma.contract.findUnique = jest.fn(async () => ({
      ...mockContract,
      pdfStorageKey: 'contracts/contract-uuid-1/test.pdf',
    }));

    const url = await service.getPdfDownloadUrl('contract-uuid-1', 600);
    expect(url).toBe('https://vault.intellicontracts.com/contracts/contract-uuid-1/test.pdf');
    expect(mockStorageProvider.getDownloadUrl).toHaveBeenCalledWith(
      'contracts/contract-uuid-1/test.pdf',
      600
    );
  });

  it('must generate and store IP Release Certificate when contract is FULLY_SIGNED and milestones accepted', async () => {
    mockPrisma.contract.findUnique = jest.fn(async () => ({
      ...mockContract,
      status: 'FULLY_SIGNED',
      milestones: [
        {
          id: 'm-1',
          title: 'Core Delivery',
          amountCents: 500000,
          currency: 'USD',
          isAccepted: true,
          acceptedAtUtc: new Date(),
        },
      ],
    }));

    const result = await service.generateAndStoreIpReleaseCertificate('contract-uuid-1');
    expect(result.certificateStorageKey).toBe('contracts/contract-uuid-1/ip-release-certificate.pdf');
    expect(result.sha256).toBeDefined();
    expect(result.downloadUrl).toBe('https://vault.intellicontracts.com/contracts/contract-uuid-1/ip-release-certificate.pdf');
    expect(mockPdfGenerator.generateIpReleaseCertificatePdf).toHaveBeenCalled();
  });

  it('must throw BadRequestException if contract is not FULLY_SIGNED when requesting IP Release Certificate', async () => {
    mockPrisma.contract.findUnique = jest.fn(async () => ({
      ...mockContract,
      status: 'PENDING_SIGNATURES',
      milestones: [{ id: 'm-1', isAccepted: true }],
    }));

    await expect(service.generateAndStoreIpReleaseCertificate('contract-uuid-1')).rejects.toThrow(BadRequestException);
  });

  it('must throw BadRequestException if any milestones are not accepted when requesting IP Release Certificate', async () => {
    mockPrisma.contract.findUnique = jest.fn(async () => ({
      ...mockContract,
      status: 'FULLY_SIGNED',
      milestones: [
        { id: 'm-1', isAccepted: true },
        { id: 'm-2', isAccepted: false },
      ],
    }));

    await expect(service.generateAndStoreIpReleaseCertificate('contract-uuid-1')).rejects.toThrow(BadRequestException);
  });
});
