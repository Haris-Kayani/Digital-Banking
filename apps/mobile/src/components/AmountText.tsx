import React from "react";
import { Text, View } from "react-native";
import { formatPkrParts } from "@ubank/shared";
import { brand } from "@ubank/theme";

interface AmountTextProps {
  paisa: bigint | number | string;
  size?: "sm" | "md" | "lg" | "hero";
  tone?: "default" | "onNavy" | "credit" | "debit";
  showPlus?: boolean;
  masked?: boolean;
}

const SIZES = {
  sm: { currency: 11, whole: 14, decimals: 12 },
  md: { currency: 12, whole: 16, decimals: 13 },
  lg: { currency: 14, whole: 24, decimals: 16 },
  hero: { currency: 15, whole: 36, decimals: 20 },
} as const;

export function AmountText({
  paisa,
  size = "md",
  tone = "default",
  showPlus = false,
  masked = false,
}: AmountTextProps) {
  const s = SIZES[size];
  const parts = formatPkrParts(paisa, { showPlus });

  const mainColor =
    tone === "onNavy"
      ? brand.colors.textOnNavy
      : tone === "credit"
        ? brand.colors.limeDark
        : brand.colors.textPrimary;

  const mutedColor =
    tone === "onNavy"
      ? brand.colors.textOnNavyMuted
      : tone === "credit"
        ? brand.colors.lime
        : brand.colors.textMuted;

  return (
    <View className="flex-row items-baseline">
      <Text
        style={{
          fontSize: s.currency,
          color: mutedColor,
          fontFamily: brand.typography.fontFamily.semibold,
          marginRight: 5,
          letterSpacing: 0.4,
        }}
      >
        {parts.sign}
        {parts.currency}
      </Text>
      {masked ? (
        <Text
          style={{
            fontSize: s.whole,
            color: mainColor,
            fontFamily: brand.typography.fontFamily.bold,
            letterSpacing: 3,
          }}
        >
          ••••••••
        </Text>
      ) : (
        <>
          <Text
            style={{
              fontSize: s.whole,
              color: mainColor,
              fontFamily: brand.typography.fontFamily.extrabold,
              fontVariant: ["tabular-nums"],
              letterSpacing: size === "hero" ? -1 : -0.3,
            }}
          >
            {parts.whole}
          </Text>
          <Text
            style={{
              fontSize: s.decimals,
              color: mutedColor,
              fontFamily: brand.typography.fontFamily.semibold,
              fontVariant: ["tabular-nums"],
            }}
          >
            {parts.decimals}
          </Text>
        </>
      )}
    </View>
  );
}
