import { describe, it, expect, beforeEach } from 'bun:test';
import { PublishContractHandler, PublishContractCommand } from '../../../../../../src/modules/contracts/application/commands/publish-contract.command';
import { IContractRepository } from '../../../../../../src/modules/contracts/domain/ports/contract.repository.port';
import { ISignatureVerifierPort } from '../../../../../../src/modules/contracts/domain/ports/signature-verifier.port';
import { Contract } from '../../../../../../src/modules/contracts/domain/entities/contract.entity';
import { ContractId } from '../../../../../../src/modules/contracts/domain/value-objects/contract-id.vo';
import { ContractStatus, ContractState } from '../../../../../../src/modules/contracts/domain/value-objects/contract-status.vo';
import { Sha256Hash } from '../../../../../../src/modules/contracts/domain/value-objects/sha256-hash.vo';
import { VerificationPin } from '../../../../../../src/modules/contracts/domain/value-objects/verification-pin.vo';
import { ContractParty } from '../../../../../../src/modules/contracts/domain/entities/contract-party.entity';
import { EventBus } from '@nestjs/cqrs';

class MockContractRepository extends IContractRepository {
  public contract: Contract | null = null;
  async findById(_id: ContractId) {
    const result: Contract | null = this.contract;
    return result;
  }
  async findByIdOrHash(_idOrHash: string) {
    const result: Contract | null = this.contract;
    return result;
  }
  async save(contract: Contract) {
    this.contract = contract;
  }
  async findExpiredPendingContracts(_currentTime: Date) {
    const list: Contract[] = [];
    return list;
  }
  async findByParentId(_parentId: ContractId) {
    const list: Contract[] = [];
    return list;
  }
  async findAll(_status?: string) {
    const list: Contract[] = this.contract ? [this.contract] : [];
    return list;
  }
}

class MockSignatureVerifier extends ISignatureVerifierPort {
  verify(): boolean { return true; }
}

describe('PublishContractHandler', () => {
  let repository: MockContractRepository;
  let verifier: MockSignatureVerifier;
  let eventBus: EventBus;
  let handler: PublishContractHandler;
  let contract: Contract;

  beforeEach(() => {
    repository = new MockContractRepository();
    verifier = new MockSignatureVerifier();
    eventBus = { publish: () => {} } as unknown as EventBus;
    handler = new PublishContractHandler(repository, verifier, eventBus);

    const party1 = new ContractParty('party-1', 'ISSUER_FREELANCER', 'issuer@test.com');
    const party2 = new ContractParty('party-2', 'RECIPIENT_CLIENT', 'client@test.com');
    contract = new Contract(
      ContractId.create('c381c855-6b58-45a9-9ff4-4b5b47a16f8b'),
      'Web Development SLA',
      ContractStatus.draft(),
      Sha256Hash.create('a'.repeat(64)),
      { title: 'Web Development SLA' },
      VerificationPin.fromHash('hash'),
      new Date(Date.now() + 86400000),
      [party1, party2],
      [],
      [],
    );
    repository.contract = contract;
  });

  it('must transition draft to PENDING_SIGNATURES when issuer signs', async () => {
    const command = new PublishContractCommand(
      'c381c855-6b58-45a9-9ff4-4b5b47a16f8b',
      { kty: 'EC', crv: 'P-256', x: 'xxx', y: 'yyy' },
      'base64sig',
      new Date(Date.now() + 86400000 * 7),
    );

    await handler.execute(command);

    expect(contract.status.value).toBe(ContractState.PENDING_SIGNATURES);
    expect(contract.signatures).toHaveLength(1);
    expect(contract.signatures[0].partyId).toBe('party-1');
  });
});
