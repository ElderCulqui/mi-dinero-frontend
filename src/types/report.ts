import type { Currency } from "./currency";

export interface MonthlySummaryCurrency {
    currency: Currency;
    income: number;
    expense: number;
}

export interface MonthlySummary {
    month: string;
    income: number;
    expense: number;
    net: number;
    byCurrency: MonthlySummaryCurrency[];
    transactionCount: number;
}
