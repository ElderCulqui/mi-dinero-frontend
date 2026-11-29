import api from "@/services/api";
import { fromMinor, toMinor } from "@/lib/money";
import type { PayStatus } from "@/types/loan";
import type { Currency } from "@/types/currency";
import type {
    ContactPlan,
    ContactPlanCurrencyTotal,
    ContactPlansResponse,
    CollectInstallmentFormData,
    InstallmentPlan,
    InstallmentPlanFormData,
    InstallmentPlanUpdateData,
    PayInstallmentFormData,
} from "@/types/installmentPlan";

const path = "/installment-plans";

const normalize = (plan: InstallmentPlan): InstallmentPlan => ({
    ...plan,
    totalAmount: fromMinor(plan.totalAmount) ?? 0,
    amountPerInstallment: fromMinor(plan.amountPerInstallment) ?? 0,
    installments_: plan.installments_?.map((installment) => ({
        ...installment,
        amount: fromMinor(installment.amount) ?? 0,
        paidAmount: fromMinor(installment.paidAmount) ?? 0,
        contactPaidAmount: fromMinor(installment.contactPaidAmount) ?? 0,
    })),
});

interface ContactPlanInstallmentApi {
    id: number;
    number: number;
    dueDate: string;
    amountMinor: string;
    cardPaidAmountMinor: string;
    contactPaidAmountMinor: string;
    contactPendingMinor: string;
    status: PayStatus;
}

interface ContactPlanApi {
    id: number;
    description: string;
    currency: Currency;
    contactId: number | null;
    totalMinor: string;
    cardPaidMinor: string;
    contactPaidMinor: string;
    contactPendingMinor: string;
    status: ContactPlan["status"];
    installments: ContactPlanInstallmentApi[];
}

interface ContactPlansApi {
    plans: ContactPlanApi[];
    summary: Array<{ currency: Currency; amountMinor: string; count: number }>;
}

const normalizeContactPlan = (plan: ContactPlanApi): ContactPlan => ({
    id: plan.id,
    description: plan.description,
    currency: plan.currency,
    contactId: plan.contactId,
    total: fromMinor(plan.totalMinor) ?? 0,
    cardPaid: fromMinor(plan.cardPaidMinor) ?? 0,
    contactPaid: fromMinor(plan.contactPaidMinor) ?? 0,
    contactPending: fromMinor(plan.contactPendingMinor) ?? 0,
    status: plan.status,
    installments: (plan.installments ?? []).map((installment) => ({
        id: installment.id,
        number: installment.number,
        dueDate: installment.dueDate,
        amount: fromMinor(installment.amountMinor) ?? 0,
        cardPaidAmount: fromMinor(installment.cardPaidAmountMinor) ?? 0,
        contactPaidAmount: fromMinor(installment.contactPaidAmountMinor) ?? 0,
        contactPending: fromMinor(installment.contactPendingMinor) ?? 0,
        status: installment.status,
    })),
});

const normalizeSummary = (
    summary: Array<{ currency: Currency; amountMinor: string; count: number }>,
): ContactPlanCurrencyTotal[] =>
    (summary ?? []).map((item) => ({
        currency: item.currency,
        amount: fromMinor(item.amountMinor) ?? 0,
        count: item.count,
    }));

export const installmentPlanService = {
    getAll: async (): Promise<InstallmentPlan[]> => {
        const { data } = await api.get(path);
        return (data as InstallmentPlan[]).map(normalize);
    },
    getById: async (id: number): Promise<InstallmentPlan> => {
        const { data } = await api.get(`${path}/${id}`);
        return normalize(data);
    },
    getByContact: async (contactId: number): Promise<ContactPlansResponse> => {
        const { data } = await api.get<ContactPlansApi>(`/contacts/${contactId}/plans`);
        return {
            plans: (data.plans ?? []).map(normalizeContactPlan),
            summary: normalizeSummary(data.summary),
        };
    },
    create: async (planData: InstallmentPlanFormData): Promise<InstallmentPlan> => {
        const { data } = await api.post(path, {
            ...planData,
            totalAmount: toMinor(planData.totalAmount),
            contactId: planData.contactId ?? null,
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
    },
    collect: async (
        planId: number,
        installmentId: number,
        collectData: CollectInstallmentFormData,
    ): Promise<unknown> => {
        const { data } = await api.post(
            `${path}/${planId}/installments/${installmentId}/collect`,
            {
                ...collectData,
                amountMinor: toMinor(collectData.amount),
            },
        );
        return data;
    },
};
