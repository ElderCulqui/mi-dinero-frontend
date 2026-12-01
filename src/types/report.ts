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

export interface CategoryExpense {
    id: number | null;
    name: string;
    color: string;
    count: number;
    total: number;
}

export interface ExpensesByCategory {
    from: string;
    to: string;
    currency: Currency;
    total: number;
    count: number;
    categories: CategoryExpense[];
}

export interface CardStatusBalance {
    accountId: number;
    currency: Currency;
    debt: number;
    creditLimit: number | null;
    availableCredit: number | null;
}

export interface CardNextCycle {
    id: number;
    periodStart: string;
    periodEnd: string;
    dueDate: string;
    statementRegisteredAt: string | null;
    bankAmount: number | null;
    bankAmountUsd: number | null;
    paidAmount: number | null;
    paidAmountUsd: number | null;
    purchasesPen: number;
    purchasesUsd: number;
    installmentsPen: number;
    installmentsUsd: number;
    computedPen: number;
    computedUsd: number;
    transactionCount: number;
}

export interface CardStatus {
    id: number;
    name: string;
    bankCurrency: Currency;
    balances: CardStatusBalance[];
    nextCycle: CardNextCycle | null;
}

export interface CardStatusResponse {
    cards: CardStatus[];
}
