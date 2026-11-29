import api from "@/services/api";
import { fromMinor, fromMinorOrNull, toMinor } from "@/lib/money";
import type { Currency } from "@/types/currency";
import type {
  CurrencyTotal,
  LiquidityReport,
  MonthlyIncome,
  MonthlyIncomeFormData,
} from "@/types/liquidity";

interface RawTotal {
  currency: Currency;
  amountMinor: string;
}

interface RawIncome {
  id: number;
  month: string;
  currency: Currency;
  amountMinor: string;
  description: string | null;
}

interface RawReport {
  month: string;
  timeZone: string;
  rate: number | null;
  rateDate: string | null;
  payments: {
    card: {
      cycleId: number;
      dueDate: string;
      penMinor: string;
      usdMinor: string;
    } | null;
    loans: Array<{
      name: string;
      dueDate: string;
      currency: Currency;
      amountMinor: string;
    }>;
    recurring: Array<{ name: string; currency: Currency; amountMinor: string }>;
    totals: RawTotal[];
  };
  collections: {
    contacts: Array<{
      contactId: number;
      name: string;
      totals: RawTotal[];
    }>;
    totals: RawTotal[];
  };
  accounts: Array<{
    id: number;
    name: string;
    currency: Currency;
    balanceMinor: string;
  }>;
  available: { totals: RawTotal[]; totalPenMinor: string | null };
  income: { items: RawIncome[]; totals: RawTotal[] };
  net: {
    penMinor: string;
    usdMinor: string;
    totalPenMinor: string | null;
    availableTotalPenMinor: string | null;
    gapPenMinor: string | null;
    incomePenMinor: string | null;
    surplusPenMinor: string | null;
  };
  warnings: string[];
}

const normalizeTotals = (totals: RawTotal[]): CurrencyTotal[] =>
  (totals ?? []).map((item) => ({
    currency: item.currency,
    amount: fromMinor(item.amountMinor) ?? 0,
  }));

const normalizeIncome = (income: RawIncome): MonthlyIncome => ({
  id: income.id,
  month: income.month.slice(0, 7),
  currency: income.currency,
  amount: fromMinor(income.amountMinor) ?? 0,
  description: income.description,
});

const numberOrNull = (value: string | null) =>
  value === null ? null : fromMinorOrNull(value);

export const liquidityService = {
  getReport: async (month?: string): Promise<LiquidityReport> => {
    const { data } = await api.get<RawReport>("/reports/liquidity", {
      params: month ? { month } : undefined,
    });

    return {
      month: data.month,
      timeZone: data.timeZone,
      rate: data.rate,
      rateDate: data.rateDate,
      payments: {
        card: data.payments.card
          ? {
              cycleId: data.payments.card.cycleId,
              dueDate: data.payments.card.dueDate,
              pen: fromMinor(data.payments.card.penMinor) ?? 0,
              usd: fromMinor(data.payments.card.usdMinor) ?? 0,
            }
          : null,
        loans: data.payments.loans.map((loan) => ({
          name: loan.name,
          dueDate: loan.dueDate,
          currency: loan.currency,
          amount: fromMinor(loan.amountMinor) ?? 0,
        })),
        recurring: data.payments.recurring.map((item) => ({
          name: item.name,
          currency: item.currency,
          amount: fromMinor(item.amountMinor) ?? 0,
        })),
        totals: normalizeTotals(data.payments.totals),
      },
      collections: {
        contacts: data.collections.contacts.map((contact) => ({
          contactId: contact.contactId,
          name: contact.name,
          totals: normalizeTotals(contact.totals),
        })),
        totals: normalizeTotals(data.collections.totals),
      },
      accounts: data.accounts.map((account) => ({
        id: account.id,
        name: account.name,
        currency: account.currency,
        balance: fromMinor(account.balanceMinor) ?? 0,
      })),
      available: {
        totals: normalizeTotals(data.available.totals),
        totalPen: numberOrNull(data.available.totalPenMinor),
      },
      income: {
        items: data.income.items.map(normalizeIncome),
        totals: normalizeTotals(data.income.totals),
      },
      net: {
        pen: fromMinor(data.net.penMinor) ?? 0,
        usd: fromMinor(data.net.usdMinor) ?? 0,
        totalPen: numberOrNull(data.net.totalPenMinor),
        availableTotalPen: numberOrNull(data.net.availableTotalPenMinor),
        gapPen: numberOrNull(data.net.gapPenMinor),
        incomePen: numberOrNull(data.net.incomePenMinor),
        surplusPen: numberOrNull(data.net.surplusPenMinor),
      },
      warnings: data.warnings ?? [],
    };
  },

  getIncomes: async (month?: string): Promise<MonthlyIncome[]> => {
    const { data } = await api.get<RawIncome[]>("/monthly-incomes", {
      params: month ? { month } : undefined,
    });
    return data.map(normalizeIncome);
  },

  createIncome: async (payload: MonthlyIncomeFormData): Promise<MonthlyIncome> => {
    const { data } = await api.post<RawIncome>("/monthly-incomes", {
      month: payload.month,
      currency: payload.currency,
      amountMinor: toMinor(payload.amount),
      description: payload.description || undefined,
    });
    return normalizeIncome(data);
  },

  deleteIncome: async (id: number): Promise<void> => {
    await api.delete(`/monthly-incomes/${id}`);
  },

  setAccountLiquidity: async (
    id: number,
    includeInLiquidity: boolean,
  ): Promise<void> => {
    await api.patch(`/accounts/${id}/liquidity`, { includeInLiquidity });
  },
};
