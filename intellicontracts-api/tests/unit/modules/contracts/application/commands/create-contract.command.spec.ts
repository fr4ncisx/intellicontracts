import { describe, it, expect, beforeEach } from 'bun:test';
import { CreateContractHandler, CreateContractCommand } from '../../../../../../src/modules/contracts/application/commands/create-contract.command';
import type { IContractRepository } from '../../../../../../src/modules/contracts/domain/ports/contract.repository.port';

import { Contract } from '../../../../../../src/modules/contracts/domain/entities/contract.entity';
import { ContractId } from '../../../../../../src/modules/contracts/domain/value-objects/contract-id.vo';
import { ContractState } from '../../../../../../src/modules/contracts/domain/value-objects/contract-status.vo';

class MockContractRepository implements IContractRepository {
  public savedContract: Contract | null = null;
  async findById(_id: ContractId) {
    const result: Contract | null = this.savedContract;
    return result;
  }
  async findByIdOrHash(_idOrHash: string) {
    const result: Contract | null = this.savedContract;
    return result;
  }
  async save(contract: Contract) {
    this.savedContract = contract;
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
    const list: Contract[] = this.savedContract ? [this.savedContract] : [];
    return list;
  }
}

describe('CreateContractHandler', () => {
  let repository: MockContractRepository;
  let handler: CreateContractHandler;

  beforeEach(() => {
    repository = new MockContractRepository();
    handler = new CreateContractHandler(repository);
  });

  it('must create a new draft contract with canonical payload, verification PIN, and milestones', async () => {
    const command = new CreateContractCommand(
      'Senior DevOps Automation Agreement',
      'DEVOPS_CLOUD',
      'freelancer@devops.io',
      'Jane Architect',
      'client@corp.com',
      'Corp LLC',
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
          description: 'Deploy AWS Landing Zone',
          deliverableCriteria: 'Automated CI/CD pipeline runs terraform plan clean',
          amountCents: 500000,
          currency: 'USD',
          estimatedDueDateUtc: new Date(Date.now() + 86400000 * 14),
        },
      ],
    );

    const result = await handler.execute(command);

    expect(result).toBeDefined();
    expect(result.title).toBe('Senior DevOps Automation Agreement');
    expect(result.status.value).toBe(ContractState.DRAFT);
    expect(result.parties).toHaveLength(2);
    expect(result.milestones).toHaveLength(1);
    expect(result.canonicalHashSha256.value).toHaveLength(64);
    expect(repository.savedContract).toBe(result);
  });
});
