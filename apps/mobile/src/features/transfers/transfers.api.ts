import { apiRequest } from "../../lib/api-client";

export const transfersApi = {
  sendRaast(payload: { recipientRaastId: string; amountPaisa: string; note?: string }) {
    return apiRequest("/v1/transfers/raast", {
      method: "POST",
      body: payload,
    });
  },
};
