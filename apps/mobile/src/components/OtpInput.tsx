import React, { useRef } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { brand } from "@ubank/theme";

interface OtpInputProps {
  value: string;
  onChange: (next: string) => void;
  length?: number;
}

export function OtpInput({ value, onChange, length = 6 }: OtpInputProps) {
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const handleChange = (text: string) => {
    const clean = text.replace(/[^\d]/g, "").slice(0, length);
    onChange(clean);
  };

  return (
    <Pressable onPress={() => inputRef.current?.focus()} className="w-full">
      <TextInput
        ref={inputRef}
        testID="otp-hidden-input"
        value={value}
        onChangeText={handleChange}
        keyboardType="number-pad"
        maxLength={length}
        autoFocus
        style={{
          position: "absolute",
          opacity: 0,
          width: 1,
          height: 1,
        }}
      />
      <View className="flex-row justify-between gap-2">
        {Array.from({ length }).map((_, idx) => {
          const digit = value[idx] ?? "";
          const isActive = idx === value.length || (idx === length - 1 && value.length === length);
          return (
            <View
              key={idx}
              style={{
                flex: 1,
                height: 54,
                borderRadius: brand.radii.md,
                backgroundColor: brand.colors.surface,
                borderWidth: isActive ? 2 : 1,
                borderColor: isActive
                  ? brand.colors.navy
                  : digit
                    ? brand.colors.navyMid
                    : brand.colors.borderStrong,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={{
                  fontSize: 22,
                  color: brand.colors.textPrimary,
                  fontFamily: brand.typography.fontFamily.bold,
                  fontVariant: ["tabular-nums"],
                }}
              >
                {digit}
              </Text>
            </View>
          );
        })}
      </View>
    </Pressable>
  );
}
