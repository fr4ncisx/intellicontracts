import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { Response } from "express";
import { DomainException } from "../../domain/exceptions/domain.exception";
import {
  ContractNotFoundException,
  ContractExpiredException,
  InvalidPinException,
  InvalidSignatureException,
  InvalidStateTransitionException,
  RateLimitExceededException,
} from "../../domain/exceptions/contract.exceptions";

@Catch(DomainException)
export class DomainExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainExceptionFilter.name);

  catch(exception: DomainException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.BAD_REQUEST;
    let title = "Domain Error";

    if (exception instanceof ContractNotFoundException) {
      status = HttpStatus.NOT_FOUND;
      title = "Not Found";
    } else if (
      exception instanceof ContractExpiredException ||
      exception instanceof InvalidStateTransitionException
    ) {
      status = HttpStatus.CONFLICT;
      title = "Conflict";
    } else if (
      exception instanceof InvalidPinException ||
      exception instanceof InvalidSignatureException
    ) {
      status = HttpStatus.UNAUTHORIZED;
      title = "Unauthorized";
    } else if (exception instanceof RateLimitExceededException) {
      status = HttpStatus.TOO_MANY_REQUESTS;
      title = "Too Many Requests";
    }

    this.logger.warn(
      `DomainException: ${exception.message} (${exception.code})`,
    );

    const body: Record<string, unknown> = {
      type: `/errors/${exception.code.toLowerCase()}`,
      title,
      status,
      detail: exception.message,
      errorCode: exception.code,
    };

    if (
      exception instanceof InvalidPinException &&
      exception.remainingAttempts !== undefined
    ) {
      body.remainingAttempts = exception.remainingAttempts;
    }

    if (
      exception instanceof RateLimitExceededException &&
      exception.retryAfterSeconds !== undefined
    ) {
      response.setHeader("Retry-After", String(exception.retryAfterSeconds));
      body.retryAfterSeconds = exception.retryAfterSeconds;
    }

    response.status(status).json(body);
  }
}
