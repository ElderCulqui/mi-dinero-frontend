import api from "@/services/api";
import { fromMinor } from "@/lib/money";
import type { MonthlySummary } from "@/types/report";

interface MonthlySummaryApi {
    month: string;
    incomeBaseMinor: number | string;
    expenseBaseMinor: number | string;
    netBaseMinor: number | string;
    byCurrency: Array<{
        currency: "PEN" | "USD";
        incomeMinor: number | string;
        expenseMinor: number | string;
    }>;
    transactionCount: number;
}

export const reportService = {
    getMonthlySummary: async (month?: string): Promise<MonthlySummary> => {
        const { data } = await api.get<MonthlySummaryApi>(
            "/reports/monthly-summary",
            { params: month ? { month } : undefined },
        );

        return {
            month: data.month,
            income: fromMinor(data.incomeBaseMinor) ?? 0,
            expense: fromMinor(data.expenseBaseMinor) ?? 0,
            net: fromMinor(data.netBaseMinor) ?? 0,
            byCurrency: data.byCurrency.map((item) => ({
                currency: item.currency,
                income: fromMinor(item.incomeMinor) ?? 0,
                expense: fromMinor(item.expenseMinor) ?? 0,
            })),
            transactionCount: data.transactionCount,
        };
    },
};
