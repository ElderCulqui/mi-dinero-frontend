import z from "zod";
import type { Currency } from "./currency";

export type CycleStatus = "abierto" | "cerrado" | "pagado";

export interface BillingCycle {
    id: number;
    userId: number;
    creditCardId: number;
    periodStart: string;
    periodEnd: string;
    dueDate: string;
    bankAmount: number | null;
    bankAmountUsd: number | null;
    minimumPayment: number | null;
    minimumPaymentUsd: number | null;
    totalBalance: number | null;
    totalBalanceUsd: number | null;
    lineUsed: number | null;
    paidAmount: number | null;
    paidAmountUsd: number | null;
    paidDate: string | null;
    statementRegisteredAt: string | null;
    status: CycleStatus;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
}

export const billingCycleSchema = z
    .object({
        periodStart: z.string().min(1, "La fecha inicial es obligatoria"),
        periodEnd: z.string().min(1, "La fecha final es obligatoria"),
        dueDate: z.string().min(1, "La fecha de vencimiento es obligatoria"),
        bankAmount: z.number().min(0).nullable().optional(),
        status: z.enum(["abierto", "cerrado", "pagado"]),
    })
    .refine(
        (data) =>
            new Date(data.periodStart) < new Date(data.periodEnd),
        {
            message: "El inicio debe ser anterior al final del periodo",
            path: ["periodEnd"],
        },
    );

export type BillingCycleFormData = z.input<typeof billingCycleSchema>;

export const billingCycleStatementSchema = z.object({
    bankAmount: z.number().min(0).nullable().optional(),
    bankAmountUsd: z.number().min(0).nullable().optional(),
    minimumPayment: z.number().min(0).nullable().optional(),
    minimumPaymentUsd: z.number().min(0).nullable().optional(),
    totalBalance: z.number().min(0).nullable().optional(),
    totalBalanceUsd: z.number().min(0).nullable().optional(),
    lineUsed: z.number().min(0).nullable().optional(),
    paidAmount: z.number().min(0).nullable().optional(),
    paidAmountUsd: z.number().min(0).nullable().optional(),
    paidDate: z.string().optional(),
    status: z.enum(["abierto", "cerrado", "pagado"]),
    updateAccountBalance: z.boolean().default(true),
});

export type BillingCycleStatementFormData = z.input<
    typeof billingCycleStatementSchema
>;

export interface BillingCycleSummary {
    bankCurrency: Currency;
    totalBankAmount: number;
    installmentsDue: number;
    computedTotalBankAmount: number;
    difference: number | null;
    totalPen: number;
    totalUsd: number;
    installmentsDuePen: number;
    installmentsDueUsd: number;
    computedPen: number;
    computedUsd: number;
    differenceUsd: number | null;
    transactionCount: number;
}
