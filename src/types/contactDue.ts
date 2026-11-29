import type { Currency } from "./currency";

export interface ContactDueCurrencyTotal {
  currency: Currency;
  amount: number;
  count: number;
}

export interface ContactDueBreakdown {
  plans: ContactDueCurrencyTotal[];
  shares: ContactDueCurrencyTotal[];
  debts: ContactDueCurrencyTotal[];
}

export interface ContactDue {
  contactId: number;
  name: string | null;
  totals: ContactDueCurrencyTotal[];
  breakdown: ContactDueBreakdown;
}

export interface ContactDueResponse {
  month: string;
  contact: ContactDue;
  totals: ContactDueCurrencyTotal[];
}

export interface ContactsDueResponse {
  month: string;
  contacts: ContactDue[];
  totals: ContactDueCurrencyTotal[];
}
