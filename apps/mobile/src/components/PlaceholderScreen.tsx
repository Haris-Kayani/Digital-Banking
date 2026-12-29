import React from "react";
import { Text, View } from "react-native";
import { brand } from "@ubank/theme";

interface PlaceholderScreenProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  badgeText?: string;
}

export function PlaceholderScreen({
  title,
  subtitle,
  icon,
  badgeText = "Coming Soon",
}: PlaceholderScreenProps) {
  return (
    <View style={{ flex: 1, backgroundColor: brand.colors.canvas }}>
      <View
        style={{
          backgroundColor: brand.colors.navy,
          paddingTop: 56,
          paddingBottom: 22,
          paddingHorizontal: 20,
          borderBottomLeftRadius: 24,
          borderBottomRightRadius: 24,
        }}
      >
        <Text
          style={{
            fontSize: 22,
            color: brand.colors.textOnNavy,
            fontFamily: brand.typography.fontFamily.extrabold,
          }}
        >
          {title}
        </Text>
      </View>

      <View className="flex-1 items-center justify-center px-8">
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 24,
            backgroundColor: brand.colors.navySoft,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 18,
          }}
        >
          {icon}
        </View>
        <View
          style={{
            backgroundColor: brand.colors.limeSoft,
            paddingHorizontal: 12,
            paddingVertical: 4,
            borderRadius: brand.radii.pill,
            marginBottom: 10,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              color: brand.colors.limeDark,
              fontFamily: brand.typography.fontFamily.bold,
              letterSpacing: 0.5,
              textTransform: "uppercase",
            }}
          >
            {badgeText}
          </Text>
        </View>
        <Text
          style={{
            fontSize: 18,
            color: brand.colors.textPrimary,
            fontFamily: brand.typography.fontFamily.bold,
            textAlign: "center",
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: brand.colors.textSecondary,
            fontFamily: brand.typography.fontFamily.regular,
            textAlign: "center",
            marginTop: 6,
            lineHeight: 20,
          }}
        >
          {subtitle}
        </Text>
      </View>
    </View>
  );
}
