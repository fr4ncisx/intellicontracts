import { Injectable, UnauthorizedException } from "@nestjs/common";

export interface GoogleOAuthUser {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
}

@Injectable()
export class GoogleOAuthService {
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly callbackUrl: string;

  constructor() {
    this.clientId = process.env.GOOGLE_CLIENT_ID || "";
    this.clientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
    this.callbackUrl =
      process.env.GOOGLE_CALLBACK_URL ||
      "http://localhost:3001/api/v1/auth/google/callback";
  }

  public getAuthorizationUrl(state?: string): string {
    if (!this.clientId) {
      throw new UnauthorizedException(
        "Google OAuth credentials are not configured",
      );
    }
    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.callbackUrl,
      response_type: "code",
      scope: "openid email profile",
      access_type: "offline",
      prompt: "consent",
      ...(state ? { state } : {}),
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  public async exchangeCodeForUser(code: string): Promise<GoogleOAuthUser> {
    if (!this.clientId || !this.clientSecret) {
      throw new UnauthorizedException(
        "Google OAuth credentials are not configured",
      );
    }
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        code,
        client_id: this.clientId,
        client_secret: this.clientSecret,
        redirect_uri: this.callbackUrl,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenResponse.ok) {
      throw new UnauthorizedException(
        "Failed to exchange Google OAuth authorization code",
      );
    }

    const tokenData = (await tokenResponse.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      throw new UnauthorizedException("Invalid Google OAuth token response");
    }

    const userInfoResponse = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      },
    );

    if (!userInfoResponse.ok) {
      throw new UnauthorizedException("Failed to retrieve Google user profile");
    }

    const userInfo = (await userInfoResponse.json()) as {
      sub: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      given_name?: string;
      family_name?: string;
    };

    if (!userInfo.email) {
      throw new UnauthorizedException(
        "Google profile does not contain an email address",
      );
    }

    if (userInfo.email_verified === false) {
      throw new UnauthorizedException(
        "Google account email address is not verified",
      );
    }

    const givenName = userInfo.given_name ?? "";
    const familyName = userInfo.family_name ?? "";
    const nameFallback = `${givenName} ${familyName}`.trim();
    const fullName = userInfo.name || nameFallback || "Google User";

    return {
      id: userInfo.sub,
      email: userInfo.email.toLowerCase().trim(),
      fullName,
    };
  }
}
