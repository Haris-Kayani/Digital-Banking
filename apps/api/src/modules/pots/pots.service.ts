import type { SavingsPotItem } from "@ubank/shared";
import { db } from "../../db/client";
import { accounts, savingsPots } from "../../db/schema";
import { recordAuditLog } from "../../plugins/audit";
import { NotFoundError } from "../../utils/errors";
import { generateAccountNumber } from "../../utils/iban";
import { findPrimaryAccountByUserId } from "../accounts/accounts.repository";
import { transferBetweenAccounts } from "../ledger/ledger.service";
import * as potsRepo from "./pots.repository";

function formatPot(row: {
  id: string;
  accountId: string;
  name: string;
  icon: string;
  balancePaisa: bigint;
  targetAmountPaisa: bigint;
  createdAt: Date;
}): SavingsPotItem {
  const progress =
    row.targetAmountPaisa > 0n
      ? Math.min(100, Number((row.balancePaisa * 100n) / row.targetAmountPaisa))
      : 0;

  return {
    id: row.id,
    accountId: row.accountId,
    name: row.name,
    icon: row.icon as SavingsPotItem["icon"],
    balancePaisa: row.balancePaisa.toString(),
    targetAmountPaisa: row.targetAmountPaisa.toString(),
    progressPercent: progress,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listUserPots(userId: string): Promise<SavingsPotItem[]> {
  const rows = await potsRepo.listPotsWithBalances(userId);
  return rows.map(formatPot);
}

export async function createUserPot(
  userId: string,
  input: { name: string; targetAmountPaisa: bigint; icon: SavingsPotItem["icon"] },
  ipAddress?: string,
): Promise<SavingsPotItem> {
  const potAccountNumber = generateAccountNumber("0901");

  const created = await db.transaction(async (tx) => {
    const [potAccount] = await tx
      .insert(accounts)
      .values({
        userId,
        kind: "SAVINGS_POT",
        label: `Pot: ${input.name}`,
        accountNumber: potAccountNumber,
        iban: null,
        currency: "PKR",
        balancePaisa: 0n,
        status: "ACTIVE",
      })
      .returning();

    if (!potAccount) {
      throw new Error("Failed to create pot account");
    }

    const [pot] = await tx
      .insert(savingsPots)
      .values({
        userId,
        accountId: potAccount.id,
        name: input.name,
        icon: input.icon,
        targetAmountPaisa: input.targetAmountPaisa,
      })
      .returning();

    if (!pot) {
      throw new Error("Failed to create savings pot");
    }

    return {
      ...pot,
      balancePaisa: potAccount.balancePaisa,
    };
  });

  await recordAuditLog({
    userId,
    action: "SAVINGS_POT_CREATED",
    resourceType: "savings_pot",
    resourceId: created.id,
    ipAddress,
    metadata: { name: input.name, targetAmountPaisa: input.targetAmountPaisa.toString() },
  });

  return formatPot(created);
}

export async function topUpUserPot(params: {
  userId: string;
  potId: string;
  amountPaisa: bigint;
  note?: string;
  idempotencyKey?: string;
  ipAddress?: string;
}) {
  const [mainAccount, pot] = await Promise.all([
    findPrimaryAccountByUserId(params.userId),
    potsRepo.findPotByIdForUser(params.potId, params.userId),
  ]);

  if (!mainAccount) {
    throw new NotFoundError("Primary account not found");
  }
  if (!pot) {
    throw new NotFoundError("Savings pot not found");
  }

  const { replayed, result } = await transferBetweenAccounts({
    fromAccountId: mainAccount.id,
    toAccountId: pot.accountId,
    amountPaisa: params.amountPaisa,
    category: "POT_TRANSFER",
    title: `Saved to ${pot.name}`,
    counterparty: `${pot.name} Pot`,
    note: params.note ?? `Transfer to ${pot.name} savings pot`,
    actorUserId: params.userId,
    idempotency: params.idempotencyKey
      ? {
          userId: params.userId,
          scope: `POST /v1/pots/${params.potId}/top-up`,
          key: params.idempotencyKey,
        }
      : undefined,
  });

  if (!replayed) {
    await recordAuditLog({
      userId: params.userId,
      action: "SAVINGS_POT_TOP_UP",
      resourceType: "savings_pot",
      resourceId: pot.id,
      ipAddress: params.ipAddress,
      metadata: {
        amountPaisa: params.amountPaisa.toString(),
        reference: result.reference,
      },
    });
  }

  const updatedPot = await potsRepo.findPotByIdForUser(params.potId, params.userId);
  if (!updatedPot) {
    throw new NotFoundError("Savings pot not found");
  }

  return {
    replayed,
    reference: result.reference,
    pot: formatPot(updatedPot),
    mainAccountBalancePaisa:
      result.balancesByAccountId[mainAccount.id] ?? mainAccount.balancePaisa.toString(),
  };
}
