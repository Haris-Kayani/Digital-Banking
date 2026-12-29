import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowUpRight,
  Bell,
  Check,
  Copy,
  Eye,
  EyeOff,
  Plus,
  ShieldCheck,
} from "lucide-react-native";
import type { AccountSummary } from "@ubank/shared";
import { brand } from "@ubank/theme";
import { getGreeting, maskIbanShort } from "../lib/formatters";
import { AmountText } from "./AmountText";
import { Wordmark } from "./Wordmark";

interface BalanceCardProps {
  fullName: string;
  account: AccountSummary | null;
  balanceMasked: boolean;
  onToggleMask: () => void;
  onPressAddMoney: () => void;
  onPressSend: () => void;
  onPressNotifications: () => void;
}

export function BalanceCard({
  fullName,
  account,
  balanceMasked,
  onToggleMask,
  onPressAddMoney,
  onPressSend,
  onPressNotifications,
}: BalanceCardProps) {
  const [copied, setCopied] = useState(false);

  const initials = fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const handleCopyIban = async () => {
    if (!account?.iban) return;
    await Clipboard.setStringAsync(account.iban);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <LinearGradient
      colors={[brand.gradients.hero[0], brand.gradients.hero[1]]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        paddingTop: 52,
        paddingBottom: 56,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
        overflow: "hidden",
      }}
    >
      {/* Subtle decorative light sheen */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: -60,
          right: -40,
          width: 220,
          height: 220,
          borderRadius: 110,
          backgroundColor: brand.colors.heroSheen,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          bottom: -80,
          left: -50,
          width: 180,
          height: 180,
          borderRadius: 90,
          backgroundColor: brand.colors.heroSheen,
        }}
      />

      {/* Header bar */}
      <View className="flex-row items-center justify-between mb-6">
        <Wordmark variant="light" size="md" />
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={onPressNotifications}
            accessibilityLabel="Notifications"
            style={{
              width: 38,
              height: 38,
              borderRadius: brand.radii.pill,
              backgroundColor: brand.colors.glassBg,
              borderWidth: 1,
              borderColor: brand.colors.glassBorder,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Bell size={18} color={brand.colors.textOnNavy} />
          </Pressable>
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: brand.radii.pill,
              backgroundColor: brand.colors.surface,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={{
                fontSize: 13,
                color: brand.colors.navy,
                fontFamily: brand.typography.fontFamily.extrabold,
              }}
            >
              {initials || "UB"}
            </Text>
          </View>
        </View>
      </View>

      {/* Greeting + verified pill */}
      <View className="flex-row items-center justify-between mb-1">
        <Text
          style={{
            fontSize: 13,
            color: brand.colors.textOnNavyMuted,
            fontFamily: brand.typography.fontFamily.medium,
          }}
        >
          {getGreeting(fullName)}
        </Text>
        <View className="flex-row items-center gap-1">
          <ShieldCheck size={13} color={brand.colors.lime} />
          <Text
            style={{
              fontSize: 11,
              color: brand.colors.textOnNavyMuted,
              fontFamily: brand.typography.fontFamily.semibold,
            }}
          >
            Raast Active
          </Text>
        </View>
      </View>

      {/* Balance row with eye toggle */}
      <View className="flex-row items-center justify-between mt-1 mb-3">
        <AmountText
          paisa={account?.balancePaisa ?? "0"}
          size="hero"
          tone="onNavy"
          masked={balanceMasked}
        />
        <Pressable
          testID="balance-eye-toggle"
          onPress={onToggleMask}
          accessibilityLabel={balanceMasked ? "Show balance" : "Hide balance"}
          style={{
            width: 36,
            height: 36,
            borderRadius: brand.radii.pill,
            backgroundColor: brand.colors.glassBg,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {balanceMasked ? (
            <EyeOff size={18} color={brand.colors.textOnNavy} />
          ) : (
            <Eye size={18} color={brand.colors.textOnNavy} />
          )}
        </Pressable>
      </View>

      {/* Copyable IBAN chip */}
      <Pressable
        onPress={handleCopyIban}
        style={{
          alignSelf: "flex-start",
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: brand.colors.glassBg,
          borderWidth: 1,
          borderColor: brand.colors.glassBorder,
          borderRadius: brand.radii.pill,
          paddingVertical: 6,
          paddingHorizontal: 12,
          marginBottom: 20,
        }}
      >
        <Text
          style={{
            fontSize: 12,
            color: brand.colors.textOnNavy,
            fontFamily: brand.typography.fontFamily.medium,
            fontVariant: ["tabular-nums"],
            letterSpacing: 0.3,
          }}
        >
          {account?.iban ? maskIbanShort(account.iban) : "Generating IBAN..."}
        </Text>
        {copied ? (
          <View className="flex-row items-center gap-1">
            <Check size={13} color={brand.colors.lime} />
            <Text
              style={{
                fontSize: 11,
                color: brand.colors.lime,
                fontFamily: brand.typography.fontFamily.bold,
              }}
            >
              Copied
            </Text>
          </View>
        ) : (
          <Copy size={13} color={brand.colors.textOnNavyMuted} />
        )}
      </Pressable>

      {/* Primary Hero Actions */}
      <View className="flex-row gap-3">
        <Pressable
          onPress={onPressAddMoney}
          style={({ pressed }) => ({
            flex: 1,
            backgroundColor: brand.colors.surface,
            borderRadius: brand.radii.md,
            paddingVertical: 13,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            opacity: pressed ? 0.9 : 1,
          })}
        >
          <Plus size={18} color={brand.colors.navy} strokeWidth={2.5} />
          <Text
            style={{
              fontSize: 14,
              color: brand.colors.navy,
              fontFamily: brand.typography.fontFamily.bold,
            }}
          >
            Add Money
          </Text>
        </Pressable>

        <Pressable
          onPress={onPressSend}
          style={({ pressed }) => ({
            flex: 1,
            backgroundColor: brand.colors.glassBg,
            borderWidth: 1,
            borderColor: brand.colors.glassBorder,
            borderRadius: brand.radii.md,
            paddingVertical: 13,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <ArrowUpRight size={18} color={brand.colors.textOnNavy} strokeWidth={2.5} />
          <Text
            style={{
              fontSize: 14,
              color: brand.colors.textOnNavy,
              fontFamily: brand.typography.fontFamily.bold,
            }}
          >
            Send
          </Text>
        </Pressable>
      </View>
    </LinearGradient>
  );
}
