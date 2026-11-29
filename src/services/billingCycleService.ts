import api from "@/services/api";
import { fromMinor, fromMinorOrNull, toMinorOrNull } from "@/lib/money";
import type {
    BillingCycle,
    BillingCycleFormData,
    BillingCycleStatementFormData,
    BillingCycleSummary,
} from "@/types/billingCycle";

const cardsPath = "/credit-cards";
const cyclesPath = "/billing-cycles";

interface BillingCycleApi {
    id: number;
    userId: number;
    creditCardId: number;
    periodStart: string;
    periodEnd: string;
    dueDate: string;
    bankAmount: number | string | null;
    bankAmountUsd: number | string | null;
    minimumPaymentMinor: number | string | null;
    minimumPaymentUsdMinor: number | string | null;
    totalBalanceMinor: number | string | null;
    totalBalanceUsdMinor: number | string | null;
    lineUsedMinor: number | string | null;
    paidAmountMinor: number | string | null;
    paidAmountUsdMinor: number | string | null;
    paidDate: string | null;
    statementRegisteredAt: string | null;
    status: BillingCycle["status"];
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
}

const normalize = (cycle: BillingCycleApi): BillingCycle => {
    const {
        minimumPaymentMinor,
        minimumPaymentUsdMinor,
        totalBalanceMinor,
        totalBalanceUsdMinor,
        lineUsedMinor,
        paidAmountMinor,
        paidAmountUsdMinor,
        bankAmount,
        bankAmountUsd,
        ...rest
    } = cycle;

    return {
        ...rest,
        bankAmount: fromMinorOrNull(bankAmount),
        bankAmountUsd: fromMinorOrNull(bankAmountUsd),
        minimumPayment: fromMinorOrNull(minimumPaymentMinor),
        minimumPaymentUsd: fromMinorOrNull(minimumPaymentUsdMinor),
        totalBalance: fromMinorOrNull(totalBalanceMinor),
        totalBalanceUsd: fromMinorOrNull(totalBalanceUsdMinor),
        lineUsed: fromMinorOrNull(lineUsedMinor),
        paidAmount: fromMinorOrNull(paidAmountMinor),
        paidAmountUsd: fromMinorOrNull(paidAmountUsdMinor),
    };
};

const toPayload = (cycleData: BillingCycleFormData) => ({
    ...cycleData,
    bankAmount: toMinorOrNull(cycleData.bankAmount),
});

export const billingCycleService = {
    getByCardId: async (cardId: string): Promise<BillingCycle[]> => {
        const { data } = await api.get(
            `${cardsPath}/${cardId}/billing-cycles`
        );
        return (data as BillingCycleApi[]).map(normalize);
    },

    create: async (
        cardId: string,
        cycleData: BillingCycleFormData,
    ): Promise<BillingCycle> => {
        const { data } = await api.post(
            `${cardsPath}/${cardId}/billing-cycles`,
            toPayload(cycleData),
        );
        return normalize(data);
    },

    update: async (
        cycleId: number,
        cycleData: BillingCycleFormData,
    ): Promise<BillingCycle> => {
        const { data } = await api.put(
            `${cyclesPath}/${cycleId}`,
            toPayload(cycleData),
        );
        return normalize(data);
    },

    updateStatement: async (
        cycleId: number,
        statementData: BillingCycleStatementFormData,
    ): Promise<BillingCycle> => {        const { data } = await api.put(
            `${cyclesPath}/${cycleId}/statement`,
            {
                bankAmount: toMinorOrNull(statementData.bankAmount),
                bankAmountUsd: toMinorOrNull(statementData.bankAmountUsd),
                minimumPaymentMinor: toMinorOrNull(
                    statementData.minimumPayment,
                ),
                minimumPaymentUsdMinor: toMinorOrNull(
                    statementData.minimumPaymentUsd,
                ),
                totalBalanceMinor: toMinorOrNull(statementData.totalBalance),
                totalBalanceUsdMinor: toMinorOrNull(
                    statementData.totalBalanceUsd,
                ),
                lineUsedMinor: toMinorOrNull(statementData.lineUsed),
                paidAmountMinor: toMinorOrNull(statementData.paidAmount),
                paidAmountUsdMinor: toMinorOrNull(
                    statementData.paidAmountUsd,
                ),
                paidDate: statementData.paidDate
                    ? new Date(statementData.paidDate).toISOString()
                    : undefined,
                status: statementData.status,
                updateAccountBalance: statementData.updateAccountBalance,
            },
        );
        return normalize(data);
    },

    getSummary: async (cycleId: number): Promise<BillingCycleSummary> => {
        const { data } = await api.get(`${cyclesPath}/${cycleId}/summary`);
        return {
            bankCurrency: data.bankCurrency,
            totalBankAmount: fromMinor(data.totalBankAmount) ?? 0,
            installmentsDue: fromMinor(data.installmentsDueMinor) ?? 0,
            computedTotalBankAmount:
                fromMinor(data.computedTotalBankAmount) ?? 0,
            difference: fromMinorOrNull(data.differenceMinor),
            totalPen: fromMinor(data.totalPenMinor) ?? 0,
            totalUsd: fromMinor(data.totalUsdMinor) ?? 0,
            installmentsDuePen: fromMinor(data.installmentsDuePenMinor) ?? 0,
            installmentsDueUsd: fromMinor(data.installmentsDueUsdMinor) ?? 0,
            computedPen: fromMinor(data.computedPenMinor) ?? 0,
            computedUsd: fromMinor(data.computedUsdMinor) ?? 0,
            differenceUsd: fromMinorOrNull(data.differenceUsdMinor),
            transactionCount: data.transactionCount,
        };
    },

    delete: async (cycleId: number): Promise<void> => {
        await api.delete(`${cyclesPath}/${cycleId}`);
    },
};
