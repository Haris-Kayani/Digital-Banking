import React from "react";
import { Pressable, Text, View } from "react-native";
import {
  ArrowDownLeft,
  ArrowUpRight,
  PiggyBank,
  ReceiptText,
  Smartphone,
  Sparkles,
} from "lucide-react-native";
import type { TransactionItem } from "@ubank/shared";
import { brand } from "@ubank/theme";
import { formatTransactionDate } from "../lib/formatters";
import { AmountText } from "./AmountText";

interface TransactionRowProps {
  transaction: TransactionItem;
  onPress: (tx: TransactionItem) => void;
  isLast?: boolean;
}

function getCategoryVisual(tx: TransactionItem) {
  if (tx.direction === "CREDIT") {
    return {
      bg: brand.colors.limeSoft,
      color: brand.colors.limeDark,
      Icon: tx.category === "WELCOME_CREDIT" ? Sparkles : ArrowDownLeft,
    };
  }
  switch (tx.category) {
    case "POT_TRANSFER":
      return { bg: brand.colors.navySoft, color: brand.colors.navy, Icon: PiggyBank };
    case "BILL_PAYMENT":
      return { bg: brand.colors.infoSoft, color: brand.colors.navyMid, Icon: ReceiptText };
    case "MOBILE_TOPUP":
      return { bg: brand.colors.warningSoft, color: brand.colors.warning, Icon: Smartphone };
    default:
      return { bg: brand.colors.navySoft, color: brand.colors.navyDark, Icon: ArrowUpRight };
  }
}

export function TransactionRow({ transaction, onPress, isLast = false }: TransactionRowProps) {
  const { bg, color, Icon } = getCategoryVisual(transaction);
  const isCredit = transaction.direction === "CREDIT";
  const signedPaisa = isCredit
    ? BigInt(transaction.amountPaisa)
    : -BigInt(transaction.amountPaisa);

  return (
    <Pressable
      testID={`tx-row-${transaction.id}`}
      onPress={() => onPress(transaction)}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 13,
        paddingHorizontal: 16,
        borderBottomWidth: isLast ? 0 : 1,
        borderBottomColor: brand.colors.border,
        backgroundColor: pressed ? brand.colors.surfaceMuted : brand.colors.surface,
      })}
    >
      <View
        style={{
          width: 42,
          height: 42,
          borderRadius: brand.radii.md,
          backgroundColor: bg,
          alignItems: "center",
          justifyContent: "center",
          marginRight: 12,
        }}
      >
        <Icon size={19} color={color} strokeWidth={2.1} />
      </View>

      <View className="flex-1 pr-2">
        <Text
          numberOfLines={1}
          style={{
            fontSize: 14,
            color: brand.colors.textPrimary,
            fontFamily: brand.typography.fontFamily.semibold,
          }}
        >
          {transaction.title}
        </Text>
        <Text
          numberOfLines={1}
          style={{
            fontSize: 12,
            color: brand.colors.textMuted,
            fontFamily: brand.typography.fontFamily.regular,
            marginTop: 2,
          }}
        >
          {formatTransactionDate(transaction.createdAt)}
        </Text>
      </View>

      <AmountText
        paisa={signedPaisa}
        size="sm"
        tone={isCredit ? "credit" : "debit"}
        showPlus={isCredit}
      />
    </Pressable>
  );
}
