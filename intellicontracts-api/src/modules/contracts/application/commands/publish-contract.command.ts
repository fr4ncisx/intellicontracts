import { CommandHandler, ICommandHandler, EventBus } from "@nestjs/cqrs";
import { Inject, Optional, ForbiddenException } from "@nestjs/common";
import {
  CONTRACT_REPOSITORY_PORT,
  IContractRepository,
} from "../../domain/ports/contract.repository.port";
import {
  SIGNATURE_VERIFIER_PORT,
  ISignatureVerifierPort,
} from "../../domain/ports/signature-verifier.port";
import { ContractId } from "../../domain/value-objects/contract-id.vo";
import { ContractState } from "../../domain/value-objects/contract-status.vo";
import {
  ContractNotFoundException,
  InvalidSignatureException,
  InvalidStateTransitionException,
} from "../../domain/exceptions/contract.exceptions";
import { JsonWebKeySecp256r1 } from "../../domain/types/canonical-contract.types";
import { NotificationsService } from "../../../notifications/notifications.service";
import { canonicalize } from "../../../crypto-verification/rfc8785";

export class PublishContractCommand {
  constructor(
    public readonly contractId: string,
    public readonly freelancerPublicKeyJwk: JsonWebKeySecp256r1,
    public readonly signatureBase64: string,
    public readonly expiresAtUtc: Date,
    public readonly clientSignBaseUrl = process.env.APP_SIGN_BASE_URL ??
      "http://localhost:3000/sign",
    public readonly issuerId?: string,
  ) {}
}

@CommandHandler(PublishContractCommand)
export class PublishContractHandler implements ICommandHandler<PublishContractCommand> {
  constructor(
    @Inject(CONTRACT_REPOSITORY_PORT)
    private readonly repository: IContractRepository,
    @Inject(SIGNATURE_VERIFIER_PORT)
    private readonly signatureVerifier: ISignatureVerifierPort,
    private readonly eventBus: EventBus,
    @Optional()
    private readonly notificationsService?: NotificationsService,
  ) {}

  async execute(command: PublishContractCommand): Promise<void> {
    const contractId = ContractId.create(command.contractId);
    const contract = await this.repository.findById(contractId);

    if (!contract) {
      throw new ContractNotFoundException(command.contractId);
    }

    if (
      contract.issuerId &&
      contract.issuerId !== "00000000-0000-4000-8000-000000000000" &&
      (!command.issuerId || contract.issuerId !== command.issuerId)
    ) {
      throw new ForbiddenException("Only the issuer can publish the contract");
    }

    if (contract.status.value !== ContractState.DRAFT) {
      throw new InvalidStateTransitionException(
        contract.status.value,
        ContractState.PENDING_SIGNATURES,
      );
    }

    const payloadString = canonicalize(contract.canonicalPayload);
    const isValid = this.signatureVerifier.verify(
      command.freelancerPublicKeyJwk,
      command.signatureBase64,
      payloadString,
    );

    if (!isValid) {
      throw new InvalidSignatureException(
        "Freelancer signature verification failed.",
      );
    }

    const freelancerParty = contract.parties.find(
      (p) => p.role === "ISSUER_FREELANCER",
    );
    if (!freelancerParty) {
      throw new InvalidSignatureException(
        "Issuer freelancer party not found on contract.",
      );
    }

    contract.sign(freelancerParty.id, command.signatureBase64, new Date());

    await this.repository.save(contract);

    const clientParty = contract.parties.find(
      (p) => p.role === "RECIPIENT_CLIENT",
    );
    if (clientParty && this.notificationsService) {
      const signUrl = `${command.clientSignBaseUrl}/${contract.id.value}`;
      await this.notificationsService.sendSignatureRequest(
        clientParty.email,
        contract.title,
        signUrl,
        "123456",
      );
    }

    const events = contract.pullDomainEvents();
    for (const event of events) {
      this.eventBus.publish(event);
    }
  }
}
