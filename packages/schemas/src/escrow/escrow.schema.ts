import { z } from "zod";

export const DepositEscrowSchema = z.object({
  amountCents: z.number().int().min(1, "El monto debe ser de al menos 1 centavo."),
  reference: z.string().min(1, "La referencia es requerida."),
});

export type DepositEscrowInput = z.infer<typeof DepositEscrowSchema>;

export const ReleaseMilestoneEscrowSchema = z.object({
  amountCents: z.number().int().min(1, "El monto debe ser de al menos 1 centavo."),
  clientSignature: z.string().min(1, "La firma del cliente es requerida."),
});

export type ReleaseMilestoneEscrowInput = z.infer<typeof ReleaseMilestoneEscrowSchema>;
