import api from "@/services/api";
import { fromMinor, toMinor, toMinorOrNull } from "@/lib/money";
import type { PaginatedResponse } from "@/types/pagination";
import { type Transfer, type TransferFormData } from "@/types/transfer";

const path = "/transfers";

type TransferApi = Omit<Transfer, "fromAmount" | "toAmount"> & {
    fromAmount: number | string;
    toAmount: number | string;
};

interface GetTransfersParams {
    page?: number;
    pageSize?: number;
}

const normalize = (transfer: TransferApi): Transfer => ({
    ...transfer,
    fromAmount: fromMinor(transfer.fromAmount) ?? 0,
    toAmount: fromMinor(transfer.toAmount) ?? 0,
});

const toPayload = (transferData: TransferFormData) => ({
    ...transferData,
    fromAmount: toMinor(transferData.fromAmount),
    toAmount: toMinorOrNull(transferData.toAmount),
});

export const transferService = {
    getAll: async (
        params?: GetTransfersParams,
    ): Promise<PaginatedResponse<Transfer>> => {
        const { data } = await api.get<
            PaginatedResponse<TransferApi> | TransferApi[]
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

    getById: async (id: number): Promise<Transfer> => {
        const { data } = await api.get<TransferApi>(`${path}/${id}`);
        return normalize(data);
    },

    create: async (transferData: TransferFormData): Promise<Transfer> => {
        const { data } = await api.post<TransferApi>(path, toPayload(transferData));
        return normalize(data);
    },

    update: async (id: number, transferData: TransferFormData): Promise<Transfer> => {
        const { data } = await api.put<TransferApi>(
            `${path}/${id}`,
            toPayload(transferData),
        );
        return normalize(data);
    },

    delete: async (id: number): Promise<void> => {
        await api.delete(`${path}/${id}`);
    },
};
