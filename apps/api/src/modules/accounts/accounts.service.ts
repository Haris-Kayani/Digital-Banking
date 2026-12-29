import type { AccountSummary } from "@ubank/shared";
import { NotFoundError } from "../../utils/errors";
import { getMonthlyAccountFlow } from "../ledger/ledger.repository";
import { findPrimaryAccountByUserId, findUserById } from "./accounts.repository";

export async function getPrimaryAccountSummary(userId: string): Promise<AccountSummary> {
  const [user, account] = await Promise.all([
    findUserById(userId),
    findPrimaryAccountByUserId(userId),
  ]);

  if (!user || !account) {
    throw new NotFoundError("Account not found");
  }

  const flow = await getMonthlyAccountFlow(account.id);

  return {
    id: account.id,
    accountNumber: account.accountNumber,
    iban: account.iban ?? "",
    raastId: user.raastId,
    currency: "PKR",
    balancePaisa: account.balancePaisa.toString(),
    status: account.status as AccountSummary["status"],
    monthlySpentPaisa: flow.monthlySpentPaisa.toString(),
    monthlyIncomingPaisa: flow.monthlyIncomingPaisa.toString(),
  };
}
