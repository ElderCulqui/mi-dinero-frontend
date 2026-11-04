import { z } from "zod";
import type { Currency } from "./currency";

export type DebtDirection = "por_cobrar" | "por_pagar";
export type DebtStatus = "pendiente" | "pagado";

export interface ContactDebt {
    id: number;
    userId: number;
    contactId: number;
    direction: DebtDirection;
    description: string;
    amount: number;
    currency: Currency;
    date: string;
    dueDate: string | null;
    status: DebtStatus;
    paidDate: string | null;
    transactionId: number | null;
    createdAt: string;
    updatedAt: string;
    deletedAt?: string | null;
    contact?: { id: number; name: string };
}

export interface ContactDebtCurrencyTotal {
    currency: Currency;
    amount: number;
    count: number;
}

export interface ContactDebtSummary {
    por_pagar: ContactDebtCurrencyTotal[];
    por_cobrar: ContactDebtCurrencyTotal[];
}

export const contactDebtSchema = z.object({
    direction: z.enum(["por_cobrar", "por_pagar"]),
    description: z
        .string()
        .min(1, "La descripción es obligatoria")
        .max(255, "Máximo 255 caracteres"),
    amount: z
        .number({ error: "Ingresa el monto" })
        .min(0.01, "Debe ser mayor a 0"),
    currency: z.enum(["PEN", "USD"]),
    date: z.string().min(1, "La fecha es obligatoria"),
    dueDate: z.string().optional(),
});

export type ContactDebtFormData = z.input<typeof contactDebtSchema>;

export const payContactDebtSchema = z.object({
    accountId: z
        .number({ error: "Selecciona una cuenta" })
        .int()
        .positive("Selecciona una cuenta"),
    date: z.string().optional(),
    description: z.string().max(255).optional(),
});

export type PayContactDebtFormData = z.input<typeof payContactDebtSchema>;
