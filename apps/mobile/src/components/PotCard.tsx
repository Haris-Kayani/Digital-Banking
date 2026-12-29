import React from "react";
import { Pressable, Text, View } from "react-native";
import { Car, GraduationCap, Home, Plane, Plus, Shield, Sparkles } from "lucide-react-native";
import { formatPkr, type SavingsPotItem } from "@ubank/shared";
import { brand } from "@ubank/theme";

const POT_ICONS = {
  shield: Shield,
  plane: Plane,
  home: Home,
  car: Car,
  graduation: GraduationCap,
  sparkles: Sparkles,
} as const;

interface PotCardProps {
  pot: SavingsPotItem;
  onPressTopUp: (pot: SavingsPotItem) => void;
}

export function PotCard({ pot, onPressTopUp }: PotCardProps) {
  const Icon = POT_ICONS[pot.icon] ?? Shield;

  return (
    <Pressable
      testID={`pot-card-${pot.id}`}
      onPress={() => onPressTopUp(pot)}
      style={({ pressed }) => ({
        width: 196,
        backgroundColor: brand.colors.surface,
        borderRadius: brand.radii.lg,
        padding: 15,
        borderWidth: 1,
        borderColor: brand.colors.border,
        opacity: pressed ? 0.92 : 1,
        shadowColor: brand.colors.navyDark,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2,
      })}
    >
      <View className="flex-row items-center justify-between mb-3">
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: brand.radii.sm,
            backgroundColor: brand.colors.navySoft,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon size={18} color={brand.colors.navy} />
        </View>
        <View
          style={{
            backgroundColor: brand.colors.limeSoft,
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: brand.radii.pill,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              color: brand.colors.limeDark,
              fontFamily: brand.typography.fontFamily.bold,
            }}
          >
            {pot.progressPercent}%
          </Text>
        </View>
      </View>

      <Text
        numberOfLines={1}
        style={{
          fontSize: 14,
          color: brand.colors.textPrimary,
          fontFamily: brand.typography.fontFamily.bold,
        }}
      >
        {pot.name}
      </Text>

      <Text
        style={{
          fontSize: 15,
          color: brand.colors.navy,
          fontFamily: brand.typography.fontFamily.extrabold,
          fontVariant: ["tabular-nums"],
          marginTop: 4,
        }}
      >
        {formatPkr(pot.balancePaisa)}
      </Text>
      <Text
        style={{
          fontSize: 11,
          color: brand.colors.textMuted,
          fontFamily: brand.typography.fontFamily.medium,
          marginTop: 1,
        }}
      >
        of {formatPkr(pot.targetAmountPaisa)}
      </Text>

      {/* Progress bar */}
      <View
        style={{
          height: 6,
          backgroundColor: brand.colors.canvas,
          borderRadius: brand.radii.pill,
          overflow: "hidden",
          marginTop: 10,
        }}
      >
        <View
          style={{
            width: `${Math.max(4, pot.progressPercent)}%`,
            height: "100%",
            backgroundColor: brand.colors.lime,
            borderRadius: brand.radii.pill,
          }}
        />
      </View>
    </Pressable>
  );
}

export function NewPotCard({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      testID="new-pot-card"
      onPress={onPress}
      style={({ pressed }) => ({
        width: 128,
        backgroundColor: brand.colors.surface,
        borderRadius: brand.radii.lg,
        padding: 15,
        borderWidth: 1.5,
        borderStyle: "dashed",
        borderColor: brand.colors.borderStrong,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: brand.radii.pill,
          backgroundColor: brand.colors.navySoft,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 8,
        }}
      >
        <Plus size={20} color={brand.colors.navy} />
      </View>
      <Text
        style={{
          fontSize: 13,
          color: brand.colors.navy,
          fontFamily: brand.typography.fontFamily.bold,
        }}
      >
        New Pot
      </Text>
      <Text
        style={{
          fontSize: 11,
          color: brand.colors.textMuted,
          fontFamily: brand.typography.fontFamily.regular,
          marginTop: 2,
          textAlign: "center",
        }}
      >
        Set a goal
      </Text>
    </Pressable>
  );
}
