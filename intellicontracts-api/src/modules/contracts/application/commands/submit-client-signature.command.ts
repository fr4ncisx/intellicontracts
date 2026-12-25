import { CommandHandler, ICommandHandler, EventBus } from "@nestjs/cqrs";
import { Inject } from "@nestjs/common";
import {
  CONTRACT_REPOSITORY_PORT,
  IContractRepository,
} from "../../domain/ports/contract.repository.port";
import {
  SIGNATURE_VERIFIER_PORT,
  ISignatureVerifierPort,
} from "../../domain/ports/signature-verifier.port";
import { ContractId } from "../../domain/value-objects/contract-id.vo";
import {
  ContractNotFoundException,
  InvalidPinException,
  InvalidSignatureException,
} from "../../domain/exceptions/contract.exceptions";
import { JsonWebKeySecp256r1 } from "../../domain/types/canonical-contract.types";
import { canonicalize } from "../../../crypto-verification/rfc8785";

export class SubmitClientSignatureCommand {
  constructor(
    public readonly contractId: string,
    public readonly pin: string,
    public readonly publicKeyJwk: JsonWebKeySecp256r1,
    public readonly signatureBase64: string,
    public readonly ip: string,
    public readonly userAgent: string,
  ) {}
}

@CommandHandler(SubmitClientSignatureCommand)
export class SubmitClientSignatureHandler implements ICommandHandler<SubmitClientSignatureCommand> {
  constructor(
    @Inject(CONTRACT_REPOSITORY_PORT)
    private readonly repository: IContractRepository,
    @Inject(SIGNATURE_VERIFIER_PORT)
    private readonly signatureVerifier: ISignatureVerifierPort,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: SubmitClientSignatureCommand): Promise<void> {
    const contractId = new ContractId(command.contractId);
    const contract = await this.repository.findById(contractId);

    if (!contract) {
      throw new ContractNotFoundException(command.contractId);
    }

    if (!contract.verificationPin.verify(command.pin)) {
      throw new InvalidPinException();
    }

    const payloadString = canonicalize(contract.canonicalPayload);
    const isValidSignature = this.signatureVerifier.verify(
      command.publicKeyJwk,
      command.signatureBase64,
      payloadString,
    );

    if (!isValidSignature) {
      throw new InvalidSignatureException("Cryptographic verification failed");
    }

    const clientParty = contract.parties.find(
      (p) => p.role === "RECIPIENT_CLIENT",
    );
    if (!clientParty) {
      throw new InvalidSignatureException(
        "Client party not registered on contract",
      );
    }

    contract.sign(clientParty.id, command.signatureBase64, new Date());

    await this.repository.save(contract);

    const events = contract.pullDomainEvents();
    for (const event of events) {
      this.eventBus.publish(event);
    }
  }
}
