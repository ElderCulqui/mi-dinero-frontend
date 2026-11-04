import { z } from "zod";
import type { Currency } from "./currency";

export interface RecurringExpense {
    id: number;
    userId: number;
    accountId: number;
    categoryId: number | null;
    name: string;
    amount: number;
    currency: Currency;
    dayOfMonth: number;
    isActive: boolean;
    lastRunMonth: string | null;
    createdAt: string;
    updatedAt: string;
    deletedAt?: string | null;
    account?: { id: number; name: string; currency: Currency };
    category?: { id: number; name: string } | null;
}

export const recurringExpenseSchema = z.object({
    name: z
        .string()
        .min(1, "El nombre es obligatorio")
        .max(100, "Máximo 100 caracteres"),
    accountId: z
        .number({ error: "Selecciona una cuenta" })
        .int()
        .positive("Selecciona una cuenta"),
    categoryId: z.number().int().positive().nullable().optional(),
    amount: z
        .number({ error: "Ingresa el monto" })
        .min(0.01, "Debe ser mayor a 0"),
    dayOfMonth: z
        .number({ error: "Ingresa el día" })
        .int()
        .min(1, "Entre 1 y 28")
        .max(28, "Entre 1 y 28"),
    isActive: z.boolean().default(true),
});

export type RecurringExpenseFormData = z.input<typeof recurringExpenseSchema>;
