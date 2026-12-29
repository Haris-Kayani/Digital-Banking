import { useCallback, useEffect, useState } from "react";
import type { SavingsPotItem } from "@ubank/shared";
import { potsApi } from "./pots.api";

export function usePots() {
  const [pots, setPots] = useState<SavingsPotItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      const res = await potsApi.list();
      setPots(res.pots);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { pots, isLoading, reload };
}
