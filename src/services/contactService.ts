import api from "@/services/api";
import { fromMinor, fromMinorOrNull } from "@/lib/money";
import type { PaginatedResponse } from "@/types/pagination";
import type { Currency } from "@/types/currency";
import type {
  ContactShare,
  ContactSharesSummary,
  ShareStatus,
} from "@/types/transactionShare";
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
