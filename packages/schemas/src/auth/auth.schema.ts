import { z } from "zod";

export const LoginSchema = z.object({
  email: z.string().email("Formato de correo electrónico inválido").max(255),
  password: z.string().min(1, "La contraseña es requerida").max(128),
});

export type LoginInput = z.infer<typeof LoginSchema>;

export const RegisterSchema = z
  .object({
    email: z.string().email("Formato de correo electrónico inválido").max(255),
    password: z
      .string()
      .min(8, "La contraseña debe tener al menos 8 caracteres.")
      .max(128),
    fullName: z
      .string()
      .min(2, "El nombre debe tener al menos 2 caracteres.")
      .max(255),
    accountType: z.enum(["individual", "company"]).default("individual"),
    country: z.string().min(2, "El país es requerido").max(64),
    state: z.string().min(2, "La provincia o estado es requerida").max(128),
    city: z.string().min(2, "La ciudad es requerida").max(128),
    phone: z.string().min(6, "El número de teléfono es requerido").max(32),
    birthDate: z.string().optional(),
    companyName: z.string().max(255).optional(),
    taxId: z.string().max(64).optional(),
    legalRepresentative: z.string().max(255).optional(),
  })
  .refine(
    (data) => {
      if (
        data.accountType === "individual" &&
        (!data.birthDate || data.birthDate.trim().length === 0)
      ) {
        return false;
      }
      return true;
    },
    {
      message: "La fecha de nacimiento es requerida para personas físicas",
      path: ["birthDate"],
    },
  )
  .refine(
    (data) => {
      if (
        data.accountType === "company" &&
        (!data.companyName ||
          !data.taxId ||
          !data.legalRepresentative ||
          data.companyName.trim().length === 0 ||
          data.taxId.trim().length === 0 ||
          data.legalRepresentative.trim().length === 0)
      ) {
        return false;
      }
      return true;
    },
    {
      message:
        "Razón social, identificación fiscal y representante legal son requeridos para personas jurídicas",
      path: ["companyName"],
    },
  );

export type RegisterInput = z.infer<typeof RegisterSchema>;

export const CompleteProfileSchema = z
  .object({
    accountType: z.enum(["individual", "company"]).default("individual"),
    country: z.string().min(2, "El país es requerido").max(64),
    state: z.string().min(2, "La provincia o estado es requerida").max(128),
    city: z.string().min(2, "La ciudad es requerida").max(128),
    phone: z.string().min(6, "El número de teléfono es requerido").max(32),
    birthDate: z.string().optional(),
    companyName: z.string().max(255).optional(),
    taxId: z.string().max(64).optional(),
    legalRepresentative: z.string().max(255).optional(),
  })
  .refine(
    (data) => {
      if (
        data.accountType === "individual" &&
        (!data.birthDate || data.birthDate.trim().length === 0)
      ) {
        return false;
      }
      return true;
    },
    {
      message: "La fecha de nacimiento es requerida para personas físicas",
      path: ["birthDate"],
    },
  )
  .refine(
    (data) => {
      if (
        data.accountType === "company" &&
        (!data.companyName ||
          !data.taxId ||
          !data.legalRepresentative ||
          data.companyName.trim().length === 0 ||
          data.taxId.trim().length === 0 ||
          data.legalRepresentative.trim().length === 0)
      ) {
        return false;
      }
      return true;
    },
    {
      message:
        "Razón social, identificación fiscal y representante legal son requeridos para personas jurídicas",
      path: ["companyName"],
    },
  );

export type CompleteProfileInput = z.infer<typeof CompleteProfileSchema>;

export const AuthUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  fullName: z.string(),
  role: z.string().optional(),
  isProfileComplete: z.boolean().optional(),
  accountType: z.string().optional().nullable(),
  country: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  birthDate: z.string().optional().nullable(),
  companyName: z.string().optional().nullable(),
  taxId: z.string().optional().nullable(),
  legalRepresentative: z.string().optional().nullable(),
  isTwoFactorEnabled: z.boolean().optional(),
  createdAt: z.string().optional(),
});

export type AuthUser = z.infer<typeof AuthUserSchema>;

export const AuthSessionSchema = z.object({
  user: AuthUserSchema,
  accessToken: z.string(),
});

export type AuthSession = z.infer<typeof AuthSessionSchema>;

export const ForgotPasswordSchema = z.object({
  email: z.string().email("Formato de correo electrónico inválido").max(255),
});

export type ForgotPasswordInput = z.infer<typeof ForgotPasswordSchema>;

export const ResetPasswordSchema = z.object({
  token: z.string().min(10, "Token de recuperación inválido"),
  newPassword: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres.")
    .max(128),
});

export type ResetPasswordInput = z.infer<typeof ResetPasswordSchema>;

export const TwoFactorVerifySchema = z.object({
  code: z
    .string()
    .regex(/^\d{6}$/, "El código debe tener exactamente 6 dígitos numéricos"),
});

export type TwoFactorVerifyInput = z.infer<typeof TwoFactorVerifySchema>;

export const TwoFactorChallengeSchema = z.object({
  challengeToken: z.string().min(10, "Token de desafío 2FA inválido"),
  code: z
    .string()
    .regex(/^\d{6}$/, "El código debe tener exactamente 6 dígitos numéricos"),
});

export type TwoFactorChallengeInput = z.infer<typeof TwoFactorChallengeSchema>;
