import api from "@/services/api";
import { fromMinor, fromMinorOrNull, toMinor, toMinorOrNull } from "@/lib/money";
import {
  type Account,
  type AccountFormData,
  type AccountType,
} from "@/types/account";
import type { Currency } from "@/types/currency";

interface AccountApi {
  id: number;
  userId: number;
  creditCardId: number | null;
  name: string;
  type: AccountType;
  currency?: Currency;
  openingBalanceMinor: string;
  openingBalanceDate: string;
  currentBalanceMinor: string;
  debtMinor?: string | null;
  availableCreditMinor?: string | null;
  creditLimit?: string | null;
  isActive?: boolean;
  isDefault?: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

const normalize = (account: AccountApi): Account => {
  const {
    openingBalanceMinor,
    openingBalanceDate,
    currentBalanceMinor,
    debtMinor,
    availableCreditMinor,
    creditLimit,
    ...rest
  } = account;

  return {
    ...rest,
    id: String(rest.id),
    openingBalance: fromMinor(openingBalanceMinor) ?? 0,
    openingBalanceDate,
    currentBalance: fromMinor(currentBalanceMinor) ?? 0,
    debt: fromMinorOrNull(debtMinor),
    availableCredit: fromMinorOrNull(availableCreditMinor),
    creditLimit: fromMinorOrNull(creditLimit) ?? undefined,
  };
};

const toPayload = (accountData: AccountFormData) => {
  const { openingBalance, openingBalanceDate, ...rest } = accountData;

  return {
    ...rest,
    openingBalanceMinor: toMinor(openingBalance),
    openingBalanceDate: openingBalanceDate
      ? new Date(`${openingBalanceDate}T00:00:00`).toISOString()
      : undefined,
    creditLimit: toMinorOrNull(accountData.creditLimit) ?? undefined,
  };
};

export const accountService = {
  getAll: async (): Promise<Account[]> => {
    const { data } = await api.get("/accounts");
    return (data as AccountApi[]).map(normalize);
  },

  getById: async (id: string): Promise<Account> => {
    const { data } = await api.get(`/accounts/${id}`);
    return normalize(data);
  },

  create: async (accountData: AccountFormData): Promise<Account> => {
    const { data } = await api.post("/accounts", toPayload(accountData));
    return normalize(data);
  },

  update: async (
    id: string,
    accountData: AccountFormData,
  ): Promise<Account> => {
    const { data } = await api.put(`/accounts/${id}`, toPayload(accountData));
    return normalize(data);
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/accounts/${id}`);
  },

  toggleStatus: async (id: string): Promise<Account> => {
    const { data } = await api.patch(`/accounts/${id}/toggle-status`);
    return normalize(data);
  },
};
