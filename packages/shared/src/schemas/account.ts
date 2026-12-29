export interface AccountSummary {
  id: string;
  accountNumber: string;
  iban: string;
  raastId: string;
  currency: "PKR";
  balancePaisa: string;
  status: "ACTIVE" | "FROZEN" | "CLOSED";
  monthlySpentPaisa: string;
  monthlyIncomingPaisa: string;
}

export type TransactionDirection = "CREDIT" | "DEBIT";

export type TransactionCategory =
  | "WELCOME_CREDIT"
  | "RAAST_TRANSFER"
  | "POT_TRANSFER"
  | "BILL_PAYMENT"
  | "MOBILE_TOPUP"
  | "CARD_SPEND"
  | "OTHER";

export interface TransactionItem {
  id: string;
  reference: string;
  title: string;
  counterparty: string;
  category: TransactionCategory;
  direction: TransactionDirection;
  amountPaisa: string;
  balanceAfterPaisa: string;
  note: string | null;
  createdAt: string;
}
