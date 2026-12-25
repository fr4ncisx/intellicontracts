import { describe, it, expect, beforeEach } from 'bun:test';
import * as crypto from 'node:crypto';
import { CreateContractHandler, CreateContractCommand } from '../../src/modules/contracts/application/commands/create-contract.command';
import { PublishContractHandler, PublishContractCommand } from '../../src/modules/contracts/application/commands/publish-contract.command';
import { SubmitClientSignatureHandler, SubmitClientSignatureCommand } from '../../src/modules/contracts/application/commands/submit-client-signature.command';
import { UnlockPublicVerificationHandler, UnlockPublicVerificationCommand } from '../../src/modules/contracts/application/commands/unlock-public-verification.command';
import { IContractRepository } from '../../src/modules/contracts/domain/ports/contract.repository.port';
import { Contract } from '../../src/modules/contracts/domain/entities/contract.entity';
import { ContractId } from '../../src/modules/contracts/domain/value-objects/contract-id.vo';
import { ContractState } from '../../src/modules/contracts/domain/value-objects/contract-status.vo';
import { CryptoVerificationService } from '../../src/modules/crypto-verification/crypto-verification.service';
import { CryptoSignatureVerifierAdapter } from '../../src/modules/contracts/infrastructure/adapters/crypto-signature-verifier.adapter';
import { EventBus } from '@nestjs/cqrs';
import { JsonWebKeySecp256r1 } from '../../src/modules/contracts/domain/types/canonical-contract.types';
import { canonicalize } from '../../src/modules/crypto-verification/rfc8785';

class InMemoryContractRepository implements IContractRepository {
  private readonly store: Record<string, Contract> = {};

  async save(contract: Contract) {
    this.store[contract.id.value] = contract;
  }

  async findById(id: ContractId) {
    const found: Contract | null = this.store[id.value] ?? null;
    return found;
  }

  async findByIdOrHash(idOrHash: string) {
    const isSha256 = /^[a-fA-F0-9]{64}$/.test(idOrHash);
    if (isSha256) {
      const found = Object.values(this.store).find(
        (c) =>
          c.canonicalHashSha256?.value.toLowerCase() ===
          idOrHash.toLowerCase(),
      );
      return found ?? null;
    }
    return this.store[idOrHash] ?? null;
  }

  async findExpiredPendingContracts() {
    const list: Contract[] = [];
    return list;
  }

  async findByParentId() {
    const list: Contract[] = [];
    return list;
  }

  async findAll() {
    const list: Contract[] = Object.values(this.store);
    return list;
  }
}

describe('Contract Lifecycle E2E Integration Suite', () => {
  let repository: InMemoryContractRepository;
  let verifierAdapter: CryptoSignatureVerifierAdapter;
  let mockEventBus: EventBus;
  let createHandler: CreateContractHandler;
  let publishHandler: PublishContractHandler;
  let submitClientSignatureHandler: SubmitClientSignatureHandler;
  let unlockVerificationHandler: UnlockPublicVerificationHandler;

  beforeEach(() => {
    repository = new InMemoryContractRepository();
    const cryptoService = new CryptoVerificationService();
    verifierAdapter = new CryptoSignatureVerifierAdapter(cryptoService);
    mockEventBus = { publish: () => {} } as unknown as EventBus;

    createHandler = new CreateContractHandler(repository);
    publishHandler = new PublishContractHandler(repository, verifierAdapter, mockEventBus);
    submitClientSignatureHandler = new SubmitClientSignatureHandler(repository, verifierAdapter, mockEventBus);
    unlockVerificationHandler = new UnlockPublicVerificationHandler(repository);
  });

  it('must seamlessly transition from Draft to Fully Signed and verify via PIN', async () => {
    const freelancerKeys = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const freelancerJwk = freelancerKeys.publicKey.export({ format: 'jwk' }) as JsonWebKeySecp256r1;

    const clientKeys = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const clientJwk = clientKeys.publicKey.export({ format: 'jwk' }) as JsonWebKeySecp256r1;

    const createCommand = new CreateContractCommand(
      'Senior DevOps Automation & Kubernetes Architecture',
      'DEVOPS_CLOUD',
      'freelancer@devops.io',
      'Jane Architect',
      'enterprise@client.com',
      'TechCorp Enterprise LLC',
      'US-EIN-99281',
      'USD',
      {
        ipOwnershipHoldback: true,
        scopeCreepProtection: true,
        feedbackTimeoutHours: 72,
      },
      [
        {
          title: 'Phase 1: Terraform IaC',
          description: 'Multi-Account AWS Landing Zone',
          deliverableCriteria: 'Automated CI/CD deployment plan',
          amountCents: 500000,
          currency: 'USD',
          estimatedDueDateUtc: new Date(Date.now() + 14 * 86400000),
        },
      ],
      'usr-uuid-1',
    );

    const contract = await createHandler.execute(createCommand);
    expect(contract.status.value).toBe(ContractState.DRAFT);
    expect(contract.title).toBe('Senior DevOps Automation & Kubernetes Architecture');

    const canonicalPayloadString = canonicalize(contract.canonicalPayload);
    const sign = crypto.createSign('SHA256');
    sign.update(canonicalPayloadString);
    sign.end();
    const freelancerSignatureBase64 = sign.sign({
      key: freelancerKeys.privateKey,
      dsaEncoding: 'ieee-p1363',
    }).toString('base64');

    const publishCommand = new PublishContractCommand(
      contract.id.value,
      freelancerJwk,
      freelancerSignatureBase64,
      new Date(Date.now() + 30 * 86400000),
      'https://app.intellicontracts.com/sign',
      contract.issuerId,
    );

    await publishHandler.execute(publishCommand);

    const publishedContract = await repository.findById(contract.id);
    expect(publishedContract).not.toBeNull();
    expect(publishedContract?.status.value).toBe(ContractState.PENDING_SIGNATURES);
    expect(publishedContract?.signatures.length).toBe(1);

    const rawPin = contract.verificationPin.rawPin ?? '';
    const clientSign = crypto.createSign('SHA256');
    clientSign.update(canonicalPayloadString);
    clientSign.end();
    const clientSignatureBase64 = clientSign.sign({
      key: clientKeys.privateKey,
      dsaEncoding: 'ieee-p1363',
    }).toString('base64');

    const submitClientCommand = new SubmitClientSignatureCommand(
      contract.id.value,
      rawPin,
      clientJwk,
      clientSignatureBase64,
      '192.168.1.1',
      'Mozilla/5.0 Enterprise Client',
    );

    await submitClientSignatureHandler.execute(submitClientCommand);

    const fullySignedContract = await repository.findById(contract.id);
    expect(fullySignedContract).not.toBeNull();
    expect(fullySignedContract?.status.value).toBe(ContractState.FULLY_SIGNED);
    expect(fullySignedContract?.signatures.length).toBe(2);

    const unlockCommand = new UnlockPublicVerificationCommand(
      contract.id.value,
      rawPin,
      '127.0.0.1',
    );

    const unlockResult = await unlockVerificationHandler.execute(unlockCommand);
    expect(unlockResult.id.value).toBe(contract.id.value);
    expect(unlockResult.status.value).toBe(ContractState.FULLY_SIGNED);
    expect(unlockResult.title).toBe('Senior DevOps Automation & Kubernetes Architecture');
  });
});
