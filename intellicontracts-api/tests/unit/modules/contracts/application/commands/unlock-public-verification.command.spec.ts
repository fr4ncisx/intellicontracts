import { beforeEach, describe, expect, it } from "bun:test";
import {
  UnlockPublicVerificationCommand,
  UnlockPublicVerificationHandler,
  clearPublicPinRateLimits,
} from "../../../../../../src/modules/contracts/application/commands/unlock-public-verification.command";
import {
  InvalidPinException,
  RateLimitExceededException,
} from "../../../../../../src/modules/contracts/domain/exceptions/contract.exceptions";
import type { IContractRepository } from "../../../../../../src/modules/contracts/domain/ports/contract.repository.port";
import type { Contract } from "../../../../../../src/modules/contracts/domain/entities/contract.entity";

describe("UnlockPublicVerificationHandler lockout policy", () => {
  const mockContract = {
    verificationPin: {
      verify: (pin: string) => pin === "123456",
    },
  } as unknown as Contract;

  const mockRepository = {
    findByIdOrHash: async () => mockContract,
  } as unknown as IContractRepository;

  const handler = new UnlockPublicVerificationHandler(mockRepository);

  beforeEach(() => {
    clearPublicPinRateLimits();
  });

  it("tracks failed attempts per IP + contract and locks for 15 minutes on the 5th failure", async () => {
    for (let attempt = 1; attempt <= 4; attempt++) {
      let caught: unknown;
      try {
        await handler.execute(
          new UnlockPublicVerificationCommand("c-1", "000000", "127.0.0.1"),
        );
      } catch (err) {
        caught = err;
      }
      expect(caught).toBeInstanceOf(InvalidPinException);
      expect((caught as InvalidPinException).remainingAttempts).toBe(
        5 - attempt,
      );
    }

    let lockErr: unknown;
    try {
      await handler.execute(
        new UnlockPublicVerificationCommand("c-1", "000000", "127.0.0.1"),
      );
    } catch (err) {
      lockErr = err;
    }
    expect(lockErr).toBeInstanceOf(RateLimitExceededException);
    expect(
      (lockErr as RateLimitExceededException).retryAfterSeconds,
    ).toBeGreaterThanOrEqual(899);

    const otherContractResult = await handler.execute(
      new UnlockPublicVerificationCommand("c-2", "123456", "127.0.0.1"),
    );
    expect(otherContractResult).toBe(mockContract);
  });
});
