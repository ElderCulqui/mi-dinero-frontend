import api from "@/services/api";
import type { PayContactDebtFormData } from "@/types/contactDebt";

export const contactDebtService = {
    pay: async (id: number, data: PayContactDebtFormData) => {
        const { data: result } = await api.patch(`/contact-debts/${id}/pay`, {
            ...data,
            date: data.date ? new Date(data.date).toISOString() : undefined,
        });
        return result;
    },
    remove: async (id: number) => {
        await api.delete(`/contact-debts/${id}`);
    },
};
