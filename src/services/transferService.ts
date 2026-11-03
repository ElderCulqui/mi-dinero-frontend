import api from "@/services/api";
import { fromMinor, toMinor, toMinorOrNull } from "@/lib/money";
import { type Transfer, type TransferFormData } from "@/types/transfer";

const path = "/transfers";

const normalize = (transfer: Transfer): Transfer => ({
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
    getAll: async (): Promise<Transfer[]> => {
        const { data } = await api.get(path);
        return (data as Transfer[]).map(normalize);
    },
    getById: async (id: number): Promise<Transfer> => {
        const { data } = await api.get(`${path}/${id}`);
        return normalize(data);
    },
    create: async (transferData: TransferFormData): Promise<Transfer> => {
        const { data } = await api.post(path, toPayload(transferData));
        return normalize(data);
    },
    update: async (id: number, transferData: TransferFormData): Promise<Transfer> => {
        const { data } = await api.put(`${path}/${id}`, toPayload(transferData));
        return normalize(data);
    },
    delete: async (id: number): Promise<void> => {
        await api.delete(`${path}/${id}`);
    },
};
