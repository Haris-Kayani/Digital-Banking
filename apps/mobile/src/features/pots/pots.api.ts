import type { CreatePotInput, SavingsPotItem, TopUpPotInput } from "@ubank/shared";
import { apiRequest } from "../../lib/api-client";
import { createIdempotencyKey } from "../../lib/formatters";

export interface TopUpPotResponse {
  replayed: boolean;
  reference: string;
  pot: SavingsPotItem;
  mainAccountBalancePaisa: string;
}

export const potsApi = {
  list() {
    return apiRequest<{ pots: SavingsPotItem[] }>("/v1/pots");
  },
  create(input: CreatePotInput) {
    return apiRequest<{ pot: SavingsPotItem }>("/v1/pots", {
      method: "POST",
      body: input,
    });
  },
  topUp(potId: string, input: TopUpPotInput, idempotencyKey = createIdempotencyKey()) {
    return apiRequest<TopUpPotResponse>(`/v1/pots/${potId}/top-up`, {
      method: "POST",
      body: input,
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
    });
  },
};
