import z from "zod";
import type { TransactionType } from "./transactionType";
import type { Currency } from "./currency";
import type { PaginatedResponse, Pagination } from "./pagination";

export type TxnStatus = "ejecutado" | "anulado";

export type TxnSource = "manual" | "loan" | "installment" | "reimbursement" | "transfer";

export interface TransactionAccount {
  id: number;
  name: string;
  currency: Currency;
}

export interface TransactionCategory {
  id: number;
  name: string;
  color: string;
  type: TransactionType;
}

export interface Transaction {
    id: number;
    userId: number;
    accountId: number;
    categoryId: number | null;
    type: TransactionType;
    amount: number;
    amountBase: number;
    description: string | null;
    date: string;
    status: TxnStatus;
    source: TxnSource;
    billingCycleId: number | null;
    loanPaymentId: number | null;
    installmentId: number | null;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
    account: TransactionAccount;
    category: TransactionCategory | null;
}

export type TransactionPagination = Pagination;

export type TransactionsResponse = PaginatedResponse<Transaction>;

export interface TransactionQueryParams {
  page?: number;
  pageSize?: number;
  accountId?: number;
  categoryId?: number;
  type?: TransactionType;
  from?: string;
  to?: string;
}

export interface TransactionFilterValue {
  accountId: string;
  categoryId: string;
  type: "all" | TransactionType;
  from: string;
  to: string;
}

export const transactionSchema = z.object({
  accountId: z
    .number({ error: "Selecciona una cuenta" })
    .int()
    .positive("Selecciona una cuenta"),
  categoryId: z.number().int().positive().nullable().optional(),
  type: z.enum(["ingreso", "egreso"]),
  date: z
    .string({ error: "La fecha es obligatoria" })
    .min(1, "La fecha es obligatoria"),
  amount: z
    .number({ error: "El monto es obligatorio" })
    .min(0.01, "El monto debe ser mayor a 0"),
  description: z.string().max(255).optional(),
});

export type TransactionFormData = z.input<typeof transactionSchema>;
