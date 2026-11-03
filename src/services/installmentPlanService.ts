import api from "@/services/api";
import { fromMinor, toMinor } from "@/lib/money";
import type { InstallmentPlan, InstallmentPlanFormData, InstallmentPlanUpdateData, PayInstallmentFormData } from "@/types/installmentPlan";

const path = "/installment-plans";

const normalize = (plan: InstallmentPlan): InstallmentPlan => ({
    ...plan,
    totalAmount: fromMinor(plan.totalAmount) ?? 0,
    amountPerInstallment: fromMinor(plan.amountPerInstallment) ?? 0,
    installments_: plan.installments_?.map((installment) => ({
        ...installment,
        amount: fromMinor(installment.amount) ?? 0,
        paidAmount: fromMinor(installment.paidAmount) ?? 0,
    })),
});

export const installmentPlanService = {
    getAll: async (): Promise<InstallmentPlan[]> => {
        const { data } = await api.get(path);
        return (data as InstallmentPlan[]).map(normalize);
    },
    getById: async (id: number): Promise<InstallmentPlan> => {
        const { data } = await api.get(`${path}/${id}`);
        return normalize(data);
    },
    create: async (planData: InstallmentPlanFormData): Promise<InstallmentPlan> => {
        const { data } = await api.post(path, {
            ...planData,
            totalAmount: toMinor(planData.totalAmount),
        });
        return normalize(data);
    },
    update: async (
        id: number,
        planData: InstallmentPlanUpdateData
    ): Promise<InstallmentPlan> => {
        const { data } = await api.put(`${path}/${id}`, planData);
        return normalize(data);
    },
    delete: async (id: number): Promise<void> => {
        await api.delete(`${path}/${id}`);
    },
    pay: async (
        planId: number,
        installmentId: number,
        payData: PayInstallmentFormData
    ): Promise<unknown> => {
        const { data } = await api.post(
            `${path}/${planId}/installments/${installmentId}/pay`,
            {
                ...payData,
                amount: toMinor(payData.amount),
            },
        );
        return data;
    }
}
