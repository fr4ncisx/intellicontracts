import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { Inject } from "@nestjs/common";
import {
  CONTRACT_REPOSITORY_PORT,
  IContractRepository,
} from "../../domain/ports/contract.repository.port";
import {
  ContractNotFoundException,
  InvalidPinException,
  RateLimitExceededException,
} from "../../domain/exceptions/contract.exceptions";
import { Contract } from "../../domain/entities/contract.entity";

export class UnlockPublicVerificationCommand {
  constructor(
    public readonly contractId: string,
    public readonly pin: string,
    public readonly ip: string,
  ) {}
}

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

const rateLimits = new Map<string, { count: number; expiresAt: number }>();

export function clearPublicPinRateLimits(): void {
  rateLimits.clear();
}

@CommandHandler(UnlockPublicVerificationCommand)
export class UnlockPublicVerificationHandler implements ICommandHandler<UnlockPublicVerificationCommand> {
  constructor(
    @Inject(CONTRACT_REPOSITORY_PORT)
    private readonly repository: IContractRepository,
  ) {}

  async execute(command: UnlockPublicVerificationCommand): Promise<Contract> {
    const key = `${command.ip}:${command.contractId}`;
    this.checkRateLimit(key);

    const contract = await this.repository.findByIdOrHash(command.contractId);

    if (!contract) {
      throw new ContractNotFoundException(command.contractId);
    }

    if (!contract.verificationPin.verify(command.pin)) {
      const { count, expiresAt } = this.recordFailedAttempt(key);
      if (count >= MAX_FAILED_ATTEMPTS) {
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil((expiresAt - Date.now()) / 1000),
        );
        throw new RateLimitExceededException(
          "Access temporarily locked.",
          retryAfterSeconds,
        );
      }
      throw new InvalidPinException(MAX_FAILED_ATTEMPTS - count);
    }

    rateLimits.delete(key);
    return contract;
  }

  private checkRateLimit(key: string): void {
    const record = rateLimits.get(key);
    const now = Date.now();
    if (
      record &&
      record.expiresAt > now &&
      record.count >= MAX_FAILED_ATTEMPTS
    ) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((record.expiresAt - now) / 1000),
      );
      throw new RateLimitExceededException(
        "Access temporarily locked.",
        retryAfterSeconds,
      );
    }
  }

  private recordFailedAttempt(key: string): {
    readonly count: number;
    readonly expiresAt: number;
  } {
    const now = Date.now();
    const record = rateLimits.get(key);
    const count = record && record.expiresAt > now ? record.count + 1 : 1;
    const expiresAt = now + LOCKOUT_DURATION_MS;
    rateLimits.set(key, { count, expiresAt });
    return { count, expiresAt };
  }
}
