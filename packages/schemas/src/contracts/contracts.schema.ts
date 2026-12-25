import { z } from "zod";

export const SUPPORTED_CURRENCIES = ["USD", "EUR", "GBP"] as const;
export const SupportedCurrencySchema = z.enum(SUPPORTED_CURRENCIES);
export type SupportedCurrency = z.infer<typeof SupportedCurrencySchema>;

export const MilestoneCreationSchema = z.object({
  title: z.string().min(1, "El título del hito es requerido"),
  description: z.string().min(1, "La descripción del hito es requerida"),
  deliverableCriteria: z.string().min(1, "Los criterios de entrega son requeridos"),
  amountCents: z.number().int().min(0, "El monto debe ser igual o mayor a cero"),
  currency: z.string().min(1),
  estimatedDueDateUtc: z.union([z.string(), z.date()]).optional(),
});

export type MilestoneCreationInput = z.infer<typeof MilestoneCreationSchema>;

export const ContractTermsSchema = z.object({
  ipOwnershipHoldback: z.boolean(),
  scopeCreepProtection: z.boolean(),
  feedbackTimeoutHours: z.number().min(1, "El timeout de feedback debe ser al menos 1 hora"),
  visualSignatureHash: z.string().optional(),
});

export type ContractTermsInput = z.infer<typeof ContractTermsSchema>;

export const CreateContractSchema = z.object({
  title: z.string().min(1, "El título del contrato es requerido").max(255),
  category: z.string().min(1, "La categoría es requerida"),
  freelancerEmail: z.string().email("Correo de freelancer inválido"),
  freelancerName: z.string().min(1, "Nombre de freelancer requerido").max(255),
  clientEmail: z.string().email("Correo de cliente inválido"),
  clientName: z.string().min(1, "Nombre de cliente requerido").max(255),
  clientTaxId: z.string().min(1, "Identificación fiscal del cliente requerida").max(64),
  currency: SupportedCurrencySchema,
  terms: ContractTermsSchema,
  milestones: z.array(MilestoneCreationSchema).min(1, "Debe incluir al menos un hito"),
});

export type CreateContractInput = z.infer<typeof CreateContractSchema>;

export const JsonWebKeySecp256r1Schema = z.object({
  kty: z.literal("EC"),
  crv: z.literal("P-256"),
  x: z.string(),
  y: z.string(),
  d: z.string().optional(),
  ext: z.boolean().optional(),
  key_ops: z.array(z.string()).optional(),
});

export type JsonWebKeySecp256r1 = z.infer<typeof JsonWebKeySecp256r1Schema>;

export const PublishContractSchema = z.object({
  freelancerPublicKeyJwk: JsonWebKeySecp256r1Schema,
  signatureBase64: z.string().min(1, "Firma requerida"),
  expiresAtUtc: z.string().min(1, "Fecha de expiración requerida"),
  clientSignBaseUrl: z.string().optional(),
  visualSignatureBase64: z.string().optional(),
  visualSignatureHash: z.string().optional(),
});

export type PublishContractInput = z.infer<typeof PublishContractSchema>;

export const SubmitClientSignatureSchema = z.object({
  pin: z.string().regex(/^\d{6}$/, "El PIN debe tener exactamente 6 dígitos numéricos."),
  publicKeyJwk: JsonWebKeySecp256r1Schema,
  signatureBase64: z.string().min(1, "Firma requerida"),
});

export type SubmitClientSignatureInput = z.infer<typeof SubmitClientSignatureSchema>;

export const SignoffMilestoneSchema = z.object({
  clientSignatureBase64: z.string().min(1, "Firma del cliente requerida"),
});

export type SignoffMilestoneInput = z.infer<typeof SignoffMilestoneSchema>;

export const AddendumMilestoneSchema = z.object({
  description: z.string().min(1, "Descripción requerida"),
  amountCents: z.number().int().min(0, "Monto inválido"),
  currency: z.string().min(1),
});

export type AddendumMilestoneInput = z.infer<typeof AddendumMilestoneSchema>;

export const CreateAddendumSchema = z.object({
  title: z.string().min(1, "Título requerido"),
  scopeDescription: z.string().min(1, "Descripción del alcance requerida"),
  additionalBudget: z.number().min(0, "Presupuesto adicional inválido"),
  currency: SupportedCurrencySchema,
  verificationPin: z.string().regex(/^\d{6}$/, "El PIN debe tener exactamente 6 dígitos numéricos."),
  milestones: z.array(AddendumMilestoneSchema).optional(),
});

export type CreateAddendumInput = z.infer<typeof CreateAddendumSchema>;

export const UnlockPublicContractSchema = z.object({
  pin: z.string().regex(/^\d{6}$/, "El PIN debe tener exactamente 6 dígitos numéricos."),
});

export type UnlockPublicContractInput = z.infer<typeof UnlockPublicContractSchema>;

export const ContractSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  category: z.string(),
  status: z.string(),
  currency: z.string(),
  totalAmountCents: z.number(),
  canonicalHash: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string().optional(),
});

export type ContractSummary = z.infer<typeof ContractSummarySchema>;
