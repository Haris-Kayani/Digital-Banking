import React from "react";
import { Text, View } from "react-native";
import { brand } from "@ubank/theme";

interface WordmarkProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  showTag?: boolean;
}

const SIZE_MAP = {
  sm: { fontSize: 19, dotSize: 6, tagSize: 10 },
  md: { fontSize: 23, dotSize: 7, tagSize: 11 },
  lg: { fontSize: 30, dotSize: 9, tagSize: 12 },
} as const;

export function Wordmark({ variant = "light", size = "md", showTag = false }: WordmarkProps) {
  const dims = SIZE_MAP[size];
  const textColor = variant === "light" ? brand.colors.textOnNavy : brand.colors.navy;
  const tagColor = variant === "light" ? brand.colors.textOnNavyMuted : brand.colors.textMuted;

  return (
    <View className="flex-row items-baseline">
      <Text
        style={{
          fontSize: dims.fontSize,
          color: textColor,
          fontFamily: brand.typography.fontFamily.extrabold,
          letterSpacing: -0.6,
        }}
      >
        {brand.identity.wordmark}
      </Text>
      <View
        style={{
          width: dims.dotSize,
          height: dims.dotSize,
          borderRadius: brand.radii.pill,
          backgroundColor: brand.colors.lime,
          marginLeft: 2,
          marginBottom: 2,
        }}
      />
      {showTag ? (
        <Text
          style={{
            fontSize: dims.tagSize,
            color: tagColor,
            fontFamily: brand.typography.fontFamily.semibold,
            marginLeft: 6,
            letterSpacing: 1.1,
            textTransform: "uppercase",
          }}
        >
          Digital
        </Text>
      ) : null}
    </View>
  );
}
