import { z } from "zod";
import type { Currency } from "./currency";

export type AccountType = "efectivo" | "cuenta_bancaria" | "tarjeta_credito";

export interface Account {
  id: string;
  userId: number;
  creditCardId: number | null;
  name: string;
  type: AccountType;
  currency?: Currency;
  openingBalance: number;
  openingBalanceDate: string;
  currentBalance: number;
  debt?: number | null;
  availableCredit?: number | null;
  creditLimit?: number;
  isActive?: boolean;
  isDefault?: boolean;
  includeInLiquidity?: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export const accountSchema = z
  .object({
    name: z
      .string()
      .min(2, "El nombre debe tener al menos 2 caracteres")
      .max(50, "El nombre no puede exceder 50 caracteres"),
    type: z.enum(["efectivo", "cuenta_bancaria", "tarjeta_credito"]),
    creditCardId: z.number().nullable().optional(),
    currency: z.enum(["PEN", "USD"]).optional(),
    openingBalance: z.number().optional(),
    openingBalanceDate: z
      .string()
      .min(1, "La fecha del saldo inicial es obligatoria"),
    creditLimit: z.number().min(0).optional(),
    isActive: z.boolean().default(true),
    isDefault: z.boolean().default(false),
  })
  .refine(
    (data) => {
      if (data.type === "tarjeta_credito") {
        return (
          data.creditLimit !== null &&
          data.creditLimit !== undefined &&
          data.creditLimit >= 0
        );
      }
      return true;
    },
    {
      message:
        "El límite de crédito es obligatorio y debe ser mayor o igual a 0 para cuentas de tipo 'tarjeta_credito'",
      path: ["creditLimit"],
    },
  );

export type AccountFormData = z.input<typeof accountSchema>;
