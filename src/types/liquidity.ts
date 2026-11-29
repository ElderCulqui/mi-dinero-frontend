import type { Currency } from "./currency";

export interface CurrencyTotal {
  currency: Currency;
  amount: number;
}

export interface MonthlyIncome {
  id: number;
  month: string;
  currency: Currency;
  amount: number;
  description: string | null;
}

export interface MonthlyIncomeFormData {
  month: string;
  currency: Currency;
  amount: number;
  description?: string;
}

export interface LiquidityReport {
  month: string;
  timeZone: string;
  rate: number | null;
  rateDate: string | null;
  payments: {
    card: { cycleId: number; dueDate: string; pen: number; usd: number } | null;
    loans: Array<{
      name: string;
      dueDate: string;
      currency: Currency;
      amount: number;
    }>;
    recurring: Array<{ name: string; currency: Currency; amount: number }>;
    totals: CurrencyTotal[];
  };
  collections: {
    contacts: Array<{
      contactId: number;
      name: string;
      totals: CurrencyTotal[];
    }>;
    totals: CurrencyTotal[];
  };
  accounts: Array<{
    id: number;
    name: string;
    currency: Currency;
    balance: number;
  }>;
  available: { totals: CurrencyTotal[]; totalPen: number | null };
  income: { items: MonthlyIncome[]; totals: CurrencyTotal[] };
  net: {
    pen: number;
    usd: number;
    totalPen: number | null;
    availableTotalPen: number | null;
    gapPen: number | null;
    incomePen: number | null;
    surplusPen: number | null;
  };
  warnings: string[];
}
