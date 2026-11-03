import api from "@/services/api";
import { fromMinor, fromMinorOrNull, toMinor, toMinorOrNull } from "@/lib/money";
import { type Account, type AccountFormData } from "@/types/account";

const normalize = (account: Account): Account => ({
  ...account,
  balance: fromMinor(account.balance) ?? 0,
  creditLimit: fromMinorOrNull(account.creditLimit) ?? undefined,
});

const toPayload = (accountData: AccountFormData) => ({
  ...accountData,
  balance: toMinor(accountData.balance),
  creditLimit: toMinorOrNull(accountData.creditLimit) ?? undefined,
});

export const accountService = {
  getAll: async (): Promise<Account[]> => {
    const { data } = await api.get("/accounts");
    return (data as Account[]).map(normalize);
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
