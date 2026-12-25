export interface UserProfileDto {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly role: "USER" | "ADMIN";
  readonly isProfileComplete?: boolean;
  readonly accountType?: string | null;
  readonly country?: string | null;
  readonly state?: string | null;
  readonly city?: string | null;
  readonly phone?: string | null;
  readonly birthDate?: string | null;
  readonly companyName?: string | null;
  readonly taxId?: string | null;
  readonly legalRepresentative?: string | null;
  readonly isTwoFactorEnabled?: boolean;
  readonly createdAt: string;
}

export interface AuthResponseDto {
  readonly accessToken?: string;
  readonly user?: UserProfileDto;
  readonly requires2FA?: boolean;
  readonly challengeToken?: string;
}
