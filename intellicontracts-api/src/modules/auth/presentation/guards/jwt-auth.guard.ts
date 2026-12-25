import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from "@nestjs/common";
import {
  JwtTokenService,
  type JwtUserPayload,
} from "../../infrastructure/jwt-token.service";

export interface AuthenticatedRequest {
  headers: {
    readonly authorization?: string;
    readonly cookie?: string;
  };
  cookies?: {
    readonly auth_token?: string;
  };
  user?: JwtUserPayload;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtTokenService: JwtTokenService) {}

  public canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException(
        "Missing or invalid authentication token",
      );
    }

    const payload = this.jwtTokenService.verifyToken(token);
    if (payload.scope === "2fa_challenge") {
      throw new UnauthorizedException(
        "Two-factor authentication verification required",
      );
    }
    request.user = payload;
    return true;
  }

  private extractToken(request: AuthenticatedRequest): string | null {
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      return authHeader.slice(7).trim();
    }

    if (request.cookies?.auth_token) {
      return request.cookies.auth_token;
    }

    const rawCookie = request.headers.cookie;
    if (rawCookie) {
      const match = rawCookie
        .split(";")
        .map((c) => c.trim())
        .find((c) => c.startsWith("auth_token="));
      if (match) {
        return match.slice("auth_token=".length);
      }
    }

    return null;
  }
}
