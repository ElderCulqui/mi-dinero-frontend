import type { TransactionFilterValue } from "@/types/transaction";

export const emptyTransactionFilters: TransactionFilterValue = {
  accountId: "all",
  categoryId: "all",
  type: "all",
  from: "",
  to: "",
};
