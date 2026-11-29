import api from "@/services/api";
import { fromMinor, fromMinorOrNull, toMinor } from "@/lib/money";
import type { PaginatedResponse } from "@/types/pagination";
import type { Currency } from "@/types/currency";
import type {
  ContactShare,
  ContactSharesSummary,
  ShareStatus,
} from "@/types/transactionShare";
import type {
  ContactDebt,
  ContactDebtFormData,
  ContactDebtSummary,
} from "@/types/contactDebt";
import type {
  ContactDueCurrencyTotal,
  ContactDueResponse,
} from "@/types/contactDue";
import { type Contact, type ContactFormData } from "@/types/contact";

const path = "/contacts"

interface ContactShareApi {
    id: number;
    transactionId: number;
    contactId: number;
    amount: string;
    status: ShareStatus;
    paidDate: string | null;
    settlementRate: number | null;
    settlementCurrency: Currency | null;
    settlementAmount: string | null;
    reimbursementTxnId: number | null;
    createdAt: string;
    updatedAt: string;
    transaction: {
        id: number;
        date: string;
        description: string | null;
        amount: string;
        type: "ingreso" | "egreso";
        status: "ejecutado" | "anulado";
        account: { id: number; name: string; currency: Currency };
        category: {
            id: number;
            name: string;
            color: string;
            type: "ingreso" | "egreso";
        } | null;
    };
}

interface ContactShareSummaryApi {
    currency: Currency;
    amountMinor: number | string;
    count: number;
}

interface ContactDebtApi {
    id: number;
    userId: number;
    contactId: number;
    direction: ContactDebt["direction"];
    description: string;
    amountMinor: string;
    currency: Currency;
    date: string;
    dueDate: string | null;
    status: ContactDebt["status"];
    paidDate: string | null;
    transactionId: number | null;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
    contact?: { id: number; name: string };
}

interface ContactDebtSummaryApi {
    currency: Currency;
    amountMinor: number | string;
    count: number;
}

interface GetContactSharesParams {
    status?: ShareStatus;
    page?: number;
    pageSize?: number;
}

const normalizeShare = (share: ContactShareApi): ContactShare => ({
    ...share,
    amount: fromMinor(share.amount) ?? 0,
    settlementAmount: fromMinorOrNull(share.settlementAmount),
    transaction: {
        ...share.transaction,
        amount: fromMinor(share.transaction.amount) ?? 0,
    },
});

const normalizeSummary = (
    summary: { pending: ContactShareSummaryApi[]; collected: ContactShareSummaryApi[] },
): ContactSharesSummary => ({
    pending: summary.pending.map((item) => ({
        currency: item.currency,
        amount: fromMinor(item.amountMinor) ?? 0,
        count: item.count,
    })),
    collected: summary.collected.map((item) => ({
        currency: item.currency,
        amount: fromMinor(item.amountMinor) ?? 0,
        count: item.count,
    })),
});

const normalizeDebt = (debt: ContactDebtApi): ContactDebt => ({
    ...debt,
    amount: fromMinor(debt.amountMinor) ?? 0,
});

const normalizeDebtSummary = (summary: {
    por_pagar: ContactDebtSummaryApi[];
    por_cobrar: ContactDebtSummaryApi[];
}): ContactDebtSummary => {
    const map = (items: ContactDebtSummaryApi[]) =>
        items.map((item) => ({
            currency: item.currency,
            amount: fromMinor(item.amountMinor) ?? 0,
            count: item.count,
        }));

    return {
        por_pagar: map(summary.por_pagar),
        por_cobrar: map(summary.por_cobrar),
    };
};

export const contactService = {
    getAll: async (): Promise<Contact[]> => {
        const { data } = await api.get(path);
        return data;
    },
    getById: async (id: number): Promise<Contact> => {
        const { data } = await api.get(`${path}/${id}`);
        return data;
    },
    getShareSummary: async (id: number): Promise<ContactSharesSummary> => {
        const { data } = await api.get(`${path}/${id}/summary`);
        return normalizeSummary(data);
    },
    getShares: async (
        id: number,
        params?: GetContactSharesParams,
    ): Promise<PaginatedResponse<ContactShare>> => {
        const { data } = await api.get<PaginatedResponse<ContactShareApi>>(
            `${path}/${id}/shares`,
            { params },
        );
        return { ...data, data: data.data.map(normalizeShare) };
    },
    getDebts: async (id: number): Promise<ContactDebt[]> => {
        const { data } = await api.get(`${path}/${id}/debts`);
        return (data as ContactDebtApi[]).map(normalizeDebt);
    },
    getDebtSummary: async (id: number): Promise<ContactDebtSummary> => {
        const { data } = await api.get(`${path}/${id}/debts/summary`);
        return normalizeDebtSummary(data);
    },
    getDue: async (id: number, month?: string): Promise<ContactDueResponse> => {
        const { data } = await api.get(`${path}/${id}/due`, {
            params: month ? { month } : undefined,
        });

        const normalizeTotals = (
            totals: Array<{ currency: Currency; amountMinor: string; count: number }>,
        ): ContactDueCurrencyTotal[] =>
            (totals ?? []).map((item) => ({
                currency: item.currency,
                amount: fromMinor(item.amountMinor) ?? 0,
                count: item.count,
            }));

        return {
            month: data.month,
            contact: {
                ...data.contact,
                totals: normalizeTotals(data.contact.totals),
                breakdown: {
                    plans: normalizeTotals(data.contact.breakdown.plans),
                    shares: normalizeTotals(data.contact.breakdown.shares),
                    debts: normalizeTotals(data.contact.breakdown.debts),
                },
            },
            totals: normalizeTotals(data.totals),
        };
    },
    createDebt: async (
        id: number,
        debtData: ContactDebtFormData,
    ): Promise<ContactDebt> => {
        const { amount, ...rest } = debtData;
        const { data } = await api.post(`${path}/${id}/debts`, {
            ...rest,
            amountMinor: toMinor(amount),
        });
        return normalizeDebt(data);
    },
    create: async (contactData: ContactFormData): Promise<Contact> => {
        const { data } = await api.post(path, contactData);
        return data;
    },
    update: async (id: number, contactData: ContactFormData): Promise<Contact> => {
        const { data } = await api.put(`${path}/${id}`, contactData);
        return data;
    },
    delete: async (id: number): Promise<void> => {
        await api.delete(`${path}/${id}`);
    },
}
