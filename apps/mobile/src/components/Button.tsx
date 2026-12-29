import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { brand } from "@ubank/theme";

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: "primary" | "white" | "glass" | "outline" | "danger";
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
  fullWidth?: boolean;
  testID?: string;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  leftIcon,
  fullWidth = false,
  testID,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const bgStyle =
    variant === "primary"
      ? { backgroundColor: brand.colors.navy }
      : variant === "white"
        ? { backgroundColor: brand.colors.surface }
        : variant === "glass"
          ? {
              backgroundColor: brand.colors.glassBg,
              borderWidth: 1,
              borderColor: brand.colors.glassBorder,
            }
          : variant === "danger"
            ? { backgroundColor: brand.colors.dangerSoft }
            : {
                backgroundColor: brand.colors.surface,
                borderWidth: 1,
                borderColor: brand.colors.borderStrong,
              };

  const textColor =
    variant === "primary" || variant === "glass"
      ? brand.colors.textOnNavy
      : variant === "danger"
        ? brand.colors.danger
        : brand.colors.navy;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        {
          borderRadius: brand.radii.md,
          paddingVertical: 14,
          paddingHorizontal: 18,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          opacity: isDisabled ? 0.55 : pressed ? 0.88 : 1,
          width: fullWidth ? "100%" : undefined,
        },
        bgStyle,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <View className="flex-row items-center gap-2">
          {leftIcon}
          <Text
            style={{
              color: textColor,
              fontSize: 15,
              fontFamily: brand.typography.fontFamily.bold,
            }}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
