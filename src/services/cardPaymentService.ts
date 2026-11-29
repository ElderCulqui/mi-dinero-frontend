import api from "@/services/api";
import { fromMinor, toMinor } from "@/lib/money";
import type { Currency } from "@/types/currency";
import type { PayStatus } from "@/types/loan";
import type {
  CardPayment,
  CardPaymentFormData,
  PendingInstallment,
} from "@/types/cardPayment";

const path = "/credit-cards";

interface CardPaymentApi {
  id: number;
  creditCardId: number;
  accountId: number;
  transferId: number;
  billingCycleId: number | null;
  amountMinor: string;
  currency: Currency;
  date: string;
  description: string | null;
  statementPaid: boolean;
  allocations: Array<{
    id: number;
    installmentId: number;
    amountMinor: string;
    installment?: {
      id: number;
      number: number;
      dueDate: string;
      amount: string;
      paidAmount: string;
      status: PayStatus;
      installmentPlan: {
        id: number;
        description: string;
        currency: Currency;
        installments: number;
      };
    };
  }>;
}

interface PendingInstallmentApi {
  id: number;
  number: number;
  dueDate: string;
  amount: string;
  paidAmount: string;
  remaining: string;
  status: PayStatus;
  planId: number;
  planDescription: string;
  planInstallments: number;
  currency: Currency;
}

const normalizePayment = (payment: CardPaymentApi): CardPayment => ({
  id: payment.id,
  creditCardId: payment.creditCardId,
  accountId: payment.accountId,
  transferId: payment.transferId,
  billingCycleId: payment.billingCycleId,
  amount: fromMinor(payment.amountMinor) ?? 0,
  currency: payment.currency,
  date: payment.date,
  description: payment.description,
  statementPaid: payment.statementPaid,
  allocations: (payment.allocations ?? []).map((allocation) => ({
    id: allocation.id,
    installmentId: allocation.installmentId,
    amount: fromMinor(allocation.amountMinor) ?? 0,
    installment: allocation.installment
      ? {
          id: allocation.installment.id,
          number: allocation.installment.number,
          dueDate: allocation.installment.dueDate,
          amount: fromMinor(allocation.installment.amount) ?? 0,
          paidAmount: fromMinor(allocation.installment.paidAmount) ?? 0,
          status: allocation.installment.status,
          planId: allocation.installment.installmentPlan.id,
          planDescription: allocation.installment.installmentPlan.description,
          planInstallments:
            allocation.installment.installmentPlan.installments,
          currency: allocation.installment.installmentPlan.currency,
        }
      : undefined,
  })),
});

const normalizePending = (
  installment: PendingInstallmentApi,
): PendingInstallment => ({
  ...installment,
  amount: fromMinor(installment.amount) ?? 0,
  paidAmount: fromMinor(installment.paidAmount) ?? 0,
  remaining: fromMinor(installment.remaining) ?? 0,
});

export const cardPaymentService = {
  getByCard: async (cardId: number): Promise<CardPayment[]> => {
    const { data } = await api.get<CardPaymentApi[]>(
      `${path}/${cardId}/payments`,
    );
    return data.map(normalizePayment);
  },

  getPendingInstallments: async (
    cardId: number,
  ): Promise<PendingInstallment[]> => {
    const { data } = await api.get<PendingInstallmentApi[]>(
      `${path}/${cardId}/pending-installments`,
    );
    return data.map(normalizePending);
  },

  create: async (
    cardId: number,
    payment: CardPaymentFormData,
  ): Promise<CardPayment> => {
    const { data } = await api.post<CardPaymentApi>(
      `${path}/${cardId}/payments`,
      {
        accountId: payment.accountId,
        currency: payment.currency,
        date: new Date(payment.date).toISOString(),
        extraMinor: toMinor(payment.extra ?? 0) ?? "0",
        description: payment.description || undefined,
        billingCycleId: payment.billingCycleId ?? undefined,
        markStatementPaid: payment.markStatementPaid,
        allocations: payment.allocations.map((allocation) => ({
          installmentId: allocation.installmentId,
          amountMinor: toMinor(allocation.amount),
        })),
      },
    );
    return normalizePayment(data);
  },
};
