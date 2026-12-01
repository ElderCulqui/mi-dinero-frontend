import api from "@/services/api";
import { fromMinor, fromMinorOrNull } from "@/lib/money";
import type {
    CardStatusResponse,
    ExpensesByCategory,
    MonthlySummary,
} from "@/types/report";
import type { Currency } from "@/types/currency";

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

interface ExpensesByCategoryApi {
    from: string;
    to: string;
    currency: Currency;
    totalMinor: number | string;
    count: number;
    categories: Array<{
        id: number | null;
        name: string;
        color: string;
        count: number;
        totalMinor: number | string;
    }>;
}

interface CardStatusApi {
    cards: Array<{
        id: number;
        name: string;
        bankCurrency: Currency;
        balances: Array<{
            accountId: number;
            currency: Currency;
            debtMinor: number | string;
            creditLimitMinor: number | string | null;
            availableCreditMinor: number | string | null;
        }>;
        nextCycle: {
            id: number;
            periodStart: string;
            periodEnd: string;
            dueDate: string;
            statementRegisteredAt: string | null;
            bankAmountMinor: number | string | null;
            bankAmountUsdMinor: number | string | null;
            paidAmountMinor: number | string | null;
            paidAmountUsdMinor: number | string | null;
            purchasesPenMinor: number | string;
            purchasesUsdMinor: number | string;
            installmentsPenMinor: number | string;
            installmentsUsdMinor: number | string;
            computedPenMinor: number | string;
            computedUsdMinor: number | string;
            transactionCount: number;
        } | null;
    }>;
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

    getExpensesByCategory: async (params: {
        from: string;
        to: string;
        currency: Currency;
    }): Promise<ExpensesByCategory> => {
        const { data } = await api.get<ExpensesByCategoryApi>(
            "/reports/expenses-by-category",
            { params },
        );

        return {
            from: data.from,
            to: data.to,
            currency: data.currency,
            total: fromMinor(data.totalMinor) ?? 0,
            count: data.count,
            categories: data.categories.map((item) => ({
                id: item.id,
                name: item.name,
                color: item.color,
                count: item.count,
                total: fromMinor(item.totalMinor) ?? 0,
            })),
        };
    },

    getCardStatus: async (): Promise<CardStatusResponse> => {
        const { data } = await api.get<CardStatusApi>("/reports/card-status");

        return {
            cards: data.cards.map((card) => ({
                id: card.id,
                name: card.name,
                bankCurrency: card.bankCurrency,
                balances: card.balances.map((balance) => ({
                    accountId: balance.accountId,
                    currency: balance.currency,
                    debt: fromMinor(balance.debtMinor) ?? 0,
                    creditLimit: fromMinorOrNull(balance.creditLimitMinor),
                    availableCredit: fromMinorOrNull(
                        balance.availableCreditMinor,
                    ),
                })),
                nextCycle: card.nextCycle
                    ? {
                          id: card.nextCycle.id,
                          periodStart: card.nextCycle.periodStart,
                          periodEnd: card.nextCycle.periodEnd,
                          dueDate: card.nextCycle.dueDate,
                          statementRegisteredAt:
                              card.nextCycle.statementRegisteredAt,
                          bankAmount: fromMinorOrNull(
                              card.nextCycle.bankAmountMinor,
                          ),
                          bankAmountUsd: fromMinorOrNull(
                              card.nextCycle.bankAmountUsdMinor,
                          ),
                          paidAmount: fromMinorOrNull(
                              card.nextCycle.paidAmountMinor,
                          ),
                          paidAmountUsd: fromMinorOrNull(
                              card.nextCycle.paidAmountUsdMinor,
                          ),
                          purchasesPen:
                              fromMinor(card.nextCycle.purchasesPenMinor) ?? 0,
                          purchasesUsd:
                              fromMinor(card.nextCycle.purchasesUsdMinor) ?? 0,
                          installmentsPen:
                              fromMinor(card.nextCycle.installmentsPenMinor) ??
                              0,
                          installmentsUsd:
                              fromMinor(card.nextCycle.installmentsUsdMinor) ??
                              0,
                          computedPen:
                              fromMinor(card.nextCycle.computedPenMinor) ?? 0,
                          computedUsd:
                              fromMinor(card.nextCycle.computedUsdMinor) ?? 0,
                          transactionCount: card.nextCycle.transactionCount,
                      }
                    : null,
            })),
        };
    },
};
