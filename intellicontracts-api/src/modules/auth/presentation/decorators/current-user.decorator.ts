import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { JwtUserPayload } from "../../infrastructure/jwt-token.service";
import type { AuthenticatedRequest } from "../guards/jwt-auth.guard";

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtUserPayload | undefined => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.user;
  },
);
