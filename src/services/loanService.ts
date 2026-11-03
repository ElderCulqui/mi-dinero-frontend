import api from "@/services/api";
import { fromMinor, toMinor } from "@/lib/money";
import type { Loan, LoanFormData, LoanUpdateData, PayLoanFormData } from "@/types/loan"

const path = "/loans";

const normalize = (loan: Loan): Loan => ({
    ...loan,
    principal: fromMinor(loan.principal) ?? 0,
    totalAmount: fromMinor(loan.totalAmount) ?? 0,
    payments: loan.payments?.map((payment) => ({
        ...payment,
        amount: fromMinor(payment.amount) ?? 0,
        paidAmount: fromMinor(payment.paidAmount) ?? 0,
    })),
});

export const loanService = {
    getAll: async (): Promise<Loan[]> => {
        const { data } = await api.get(path);
        return (data as Loan[]).map(normalize);
    },
    getById: async (id: number): Promise<Loan> => {
        const { data } = await api.get(`${path}/${id}`);
        return normalize(data);
    },
    create: async (loanData: LoanFormData): Promise<Loan> => {
        const { data } = await api.post(path, {
            ...loanData,
            principal: toMinor(loanData.principal),
            totalAmount: toMinor(loanData.totalAmount),
        });
        return normalize(data);
    },
    update: async (id: number, loanData: LoanUpdateData): Promise<Loan> => {
        const { data } = await api.put(`${path}/${id}`, loanData);
        return normalize(data);
    },
    delete: async (id: number): Promise<void> => {
        await api.delete(`${path}/${id}`);
    },
    pay: async (
        loanId: number,
        paymentId: number,
        payData: PayLoanFormData
    ): Promise<unknown> => {
        const { data } = await api.post(
            `${path}/${loanId}/payments/${paymentId}/pay`,
            {
                ...payData,
                amount: toMinor(payData.amount),
            },
        );
        return data;
    }
}
