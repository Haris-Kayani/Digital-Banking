import { useCallback, useEffect, useState } from "react";
import type { AccountSummary, TransactionItem } from "@ubank/shared";
import { accountsApi } from "./accounts.api";

export function useAccountData() {
  const [account, setAccount] = useState<AccountSummary | null>(null);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setError(null);
    try {
      const [accRes, txRes] = await Promise.all([
        accountsApi.getPrimaryAccount(),
        accountsApi.getTransactions(20),
      ]);
      setAccount(accRes.account);
      setTransactions(txRes.transactions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load account data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { account, transactions, isLoading, error, reload };
}
