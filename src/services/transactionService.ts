import api from "@/services/api";
import { fromMinor, toMinor } from "@/lib/money";
import type { 
    Transaction,
    TransactionFormData,
    TransactionsResponse,
} from "@/types/transaction";

const path = "/transactions";

interface GetTransactionsParams {
    page?: number;
    pageSize?: number;
}

const normalize = (transaction: Transaction): Transaction => ({
    ...transaction,
    amount: fromMinor(transaction.amount) ?? 0,
    amountBase: fromMinor(transaction.amountBase) ?? 0,
});

const toPayload = (transactionData: TransactionFormData) => ({
    ...transactionData,
    amount: toMinor(transactionData.amount),
});

export const transactionService = {
    getAll: async (
        params?: GetTransactionsParams,
    ): Promise<TransactionsResponse> => {
        const { data } = await api.get<
            TransactionsResponse | Transaction[]
        >(path, { params });

        if (Array.isArray(data)) {
            return {
                data: data.map(normalize),
                pagination: {
                    page: 1,
                    pageSize: data.length,
                    total: data.length,
                    totalPages: 1,
                    hasNextPage: false,
                    hasPreviousPage: false,
                },
            };
        }

        return {
            ...data,
            data: data.data.map(normalize),
        };
    },
    
    getById: async (id: number): Promise<Transaction> => {
        const { data } = await api.get<Transaction>(`${path}/${id}`);
        return normalize(data);
    },

    create: async (
        transactionData: TransactionFormData,
    ) : Promise<Transaction> => {
        const { data } = await api.post(`${path}`, toPayload(transactionData));
        return normalize(data);
    },

    update : async (
        transactionId: number,
        transactionData: TransactionFormData,
    ) : Promise<Transaction> => {
        const { data } = await api.put(
            `${path}/${transactionId}`,
            toPayload(transactionData),
        );
        return normalize(data);
    },

    delete : async (transactionId : number) : Promise<void> => {
        await api.delete(`${path}/${transactionId}`);
    },
};
