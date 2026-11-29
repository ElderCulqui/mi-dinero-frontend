import type { Currency } from "./currency";
import type { PayStatus } from "./loan";

export interface PendingInstallment {
  id: number;
  number: number;
  dueDate: string;
  amount: number;
  paidAmount: number;
  remaining: number;
  status: PayStatus;
  planId: number;
  planDescription: string;
  planInstallments: number;
  currency: Currency;
}

export interface CardPaymentInstallment {
  id: number;
  number: number;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: PayStatus;
  planId: number;
  planDescription: string;
  planInstallments: number;
  currency: Currency;
}

export interface CardPaymentAllocation {
  id: number;
  installmentId: number;
  amount: number;
  installment?: CardPaymentInstallment;
}

export interface CardPayment {
  id: number;
  creditCardId: number;
  accountId: number;
  transferId: number;
  billingCycleId: number | null;
  amount: number;
  currency: Currency;
  date: string;
  description: string | null;
  statementPaid: boolean;
  allocations: CardPaymentAllocation[];
}

export interface CardPaymentFormData {
  accountId: number;
  currency: Currency;
  date: string;
  extra: number;
  description?: string;
  billingCycleId?: number | null;
  markStatementPaid: boolean;
  allocations: Array<{ installmentId: number; amount: number }>;
}
