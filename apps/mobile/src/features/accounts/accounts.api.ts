import type { AccountSummary, TransactionItem } from "@ubank/shared";
import { apiRequest } from "../../lib/api-client";

export const accountsApi = {
  getPrimaryAccount() {
    return apiRequest<{ account: AccountSummary }>("/v1/accounts/me");
  },
  getTransactions(limit = 20) {
    return apiRequest<{ transactions: TransactionItem[] }>(`/v1/transactions?limit=${limit}`);
  },
};
