import api from "@/services/api";
import { fromMinor, toMinor } from "@/lib/money";
import type {
    RecurringExpense,
    RecurringExpenseFormData,
} from "@/types/recurringExpense";

const path = "/recurring-expenses";

interface RecurringExpenseApi {
    id: number;
    userId: number;
    accountId: number;
    categoryId: number | null;
    name: string;
    amountMinor: number | string;
    currency: RecurringExpense["currency"];
    dayOfMonth: number;
    isActive: boolean;
    lastRunMonth: string | null;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
    account?: { id: number; name: string; currency: RecurringExpense["currency"] };
    category?: { id: number; name: string } | null;
}

const normalize = (item: RecurringExpenseApi): RecurringExpense => {
    const { amountMinor, ...rest } = item;
    return { ...rest, amount: fromMinor(amountMinor) ?? 0 };
};

const toPayload = (data: RecurringExpenseFormData) => ({
    name: data.name,
    accountId: data.accountId,
    categoryId: data.categoryId ?? null,
    amountMinor: toMinor(data.amount),
    dayOfMonth: data.dayOfMonth,
    isActive: data.isActive,
});

export const recurringExpenseService = {
    getAll: async (): Promise<RecurringExpense[]> => {
        const { data } = await api.get(path);
        return (data as RecurringExpenseApi[]).map(normalize);
    },
    create: async (data: RecurringExpenseFormData): Promise<RecurringExpense> => {
        const { data: result } = await api.post(path, toPayload(data));
        return normalize(result);
    },
    update: async (
        id: number,
        data: RecurringExpenseFormData,
    ): Promise<RecurringExpense> => {
        const { data: result } = await api.put(`${path}/${id}`, toPayload(data));
        return normalize(result);
    },
    delete: async (id: number): Promise<void> => {
        await api.delete(`${path}/${id}`);
    },
};
