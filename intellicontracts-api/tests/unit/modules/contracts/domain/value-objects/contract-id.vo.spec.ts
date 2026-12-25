import { describe, it, expect } from 'bun:test';
import { ContractId, InvalidContractIdException } from '../../../../../../src/modules/contracts/domain/value-objects/contract-id.vo';

describe('ContractId Value Object', () => {
  it('should accept valid UUID v4', () => {
    const validUuid = 'c381c855-6b58-45a9-9ff4-4b5b47a16f8b';
    const id = new ContractId(validUuid);
    expect(id.value).toBe(validUuid);
    expect(id.toString()).toBe(validUuid);
  });

  it('should reject invalid UUIDs and strings', () => {
    expect(() => new ContractId('not-a-uuid')).toThrow(InvalidContractIdException);
    expect(() => new ContractId('c381c855-6b58-15a9-9ff4-4b5b47a16f8b')).toThrow(InvalidContractIdException); // v1
    expect(() => new ContractId('')).toThrow(InvalidContractIdException);
    expect(() => new ContractId('c381c855-6b58-45a9-9ff4-4b5b47a16f8b-extra')).toThrow(InvalidContractIdException);
  });

  it('should correctly compare equality ignoring case', () => {
    const id1 = new ContractId('C381C855-6B58-45A9-9FF4-4B5B47A16F8B');
    const id2 = new ContractId('c381c855-6b58-45a9-9ff4-4b5b47a16f8b');
    expect(id1.equals(id2)).toBe(true);
  });
});
