import React, { useEffect, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";
import { Delete, Fingerprint } from "lucide-react-native";
import { brand } from "@ubank/theme";

interface MpinPadProps {
  value: string;
  onChange: (next: string) => void;
  maxLength?: number;
  disabled?: boolean;
  showBiometric?: boolean;
  onBiometricPress?: () => void;
}

const KEYS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["bio", "0", "del"],
] as const;

export function MpinPad({
  value,
  onChange,
  maxLength = 4,
  disabled = false,
  showBiometric = false,
  onBiometricPress,
}: MpinPadProps) {
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  useEffect(() => {
    if (!showBiometric || Platform.OS === "web") {
      setBiometricAvailable(false);
      return;
    }
    let mounted = true;
    Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ])
      .then(([hasHardware, isEnrolled]) => {
        if (mounted) setBiometricAvailable(hasHardware && isEnrolled);
      })
      .catch(() => {
        if (mounted) setBiometricAvailable(false);
      });
    return () => {
      mounted = false;
    };
  }, [showBiometric]);

  const handleDigit = (digit: string) => {
    if (disabled || value.length >= maxLength) return;
    onChange(value + digit);
  };

  const handleDelete = () => {
    if (disabled || value.length === 0) return;
    onChange(value.slice(0, -1));
  };

  return (
    <View className="w-full items-center">
      {/* 4-digit MPIN dot indicators */}
      <View className="flex-row items-center justify-center gap-4 mb-5">
        {Array.from({ length: maxLength }).map((_, idx) => {
          const filled = idx < value.length;
          return (
            <View
              key={idx}
              style={{
                width: 16,
                height: 16,
                borderRadius: brand.radii.pill,
                backgroundColor: filled ? brand.colors.navy : brand.colors.canvas,
                borderWidth: 2,
                borderColor: filled ? brand.colors.navy : brand.colors.borderStrong,
              }}
            />
          );
        })}
      </View>

      {/* Custom numeric keypad */}
      <View className="w-full gap-2.5">
        {KEYS.map((row, rowIdx) => (
          <View key={rowIdx} className="flex-row justify-between gap-2.5">
            {row.map((key) => {
              if (key === "bio") {
                if (!biometricAvailable || !onBiometricPress) {
                  return <View key={key} style={{ flex: 1, height: 54 }} />;
                }
                return (
                  <Pressable
                    key={key}
                    onPress={onBiometricPress}
                    accessibilityLabel="Unlock with biometrics"
                    style={({ pressed }) => ({
                      flex: 1,
                      height: 54,
                      borderRadius: brand.radii.md,
                      backgroundColor: pressed ? brand.colors.navySoft : brand.colors.canvas,
                      alignItems: "center",
                      justifyContent: "center",
                    })}
                  >
                    <Fingerprint size={24} color={brand.colors.navy} />
                  </Pressable>
                );
              }

              if (key === "del") {
                return (
                  <Pressable
                    key={key}
                    testID="mpin-key-del"
                    onPress={handleDelete}
                    accessibilityLabel="Backspace"
                    style={({ pressed }) => ({
                      flex: 1,
                      height: 54,
                      borderRadius: brand.radii.md,
                      backgroundColor: pressed ? brand.colors.navySoft : brand.colors.canvas,
                      alignItems: "center",
                      justifyContent: "center",
                    })}
                  >
                    <Delete size={22} color={brand.colors.textSecondary} />
                  </Pressable>
                );
              }

              return (
                <Pressable
                  key={key}
                  testID={`mpin-key-${key}`}
                  onPress={() => handleDigit(key)}
                  style={({ pressed }) => ({
                    flex: 1,
                    height: 54,
                    borderRadius: brand.radii.md,
                    backgroundColor: pressed ? brand.colors.navySoft : brand.colors.surface,
                    borderWidth: 1,
                    borderColor: brand.colors.border,
                    alignItems: "center",
                    justifyContent: "center",
                  })}
                >
                  <Text
                    style={{
                      fontSize: 21,
                      color: brand.colors.textPrimary,
                      fontFamily: brand.typography.fontFamily.bold,
                      fontVariant: ["tabular-nums"],
                    }}
                  >
                    {key}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}
