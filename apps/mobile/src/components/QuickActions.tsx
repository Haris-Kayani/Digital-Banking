import React from "react";
import { Pressable, Text, View } from "react-native";
import { QrCode, ReceiptText, Send, Smartphone } from "lucide-react-native";
import { brand } from "@ubank/theme";

export type QuickActionKey = "raast" | "bills" | "topup" | "qr";

interface QuickActionsProps {
  onSelect: (action: QuickActionKey) => void;
}

const ITEMS: Array<{
  key: QuickActionKey;
  label: string;
  bg: string;
  color: string;
  Icon: typeof Send;
}> = [
  { key: "raast", label: "Raast", bg: brand.colors.navySoft, color: brand.colors.navy, Icon: Send },
  {
    key: "bills",
    label: "Bills",
    bg: brand.colors.infoSoft,
    color: brand.colors.navyMid,
    Icon: ReceiptText,
  },
  {
    key: "topup",
    label: "Top-up",
    bg: brand.colors.limeSoft,
    color: brand.colors.limeDark,
    Icon: Smartphone,
  },
  {
    key: "qr",
    label: "Scan QR",
    bg: brand.colors.navySoft,
    color: brand.colors.navyDark,
    Icon: QrCode,
  },
];

export function QuickActions({ onSelect }: QuickActionsProps) {
  return (
    <View
      style={{
        marginHorizontal: 20,
        marginTop: -30,
        backgroundColor: brand.colors.surface,
        borderRadius: brand.radii.lg,
        paddingVertical: 16,
        paddingHorizontal: 10,
        flexDirection: "row",
        justifyContent: "space-between",
        borderWidth: 1,
        borderColor: brand.colors.border,
        shadowColor: brand.colors.navyDark,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 4,
      }}
    >
      {ITEMS.map(({ key, label, bg, color, Icon }) => (
        <Pressable
          key={key}
          onPress={() => onSelect(key)}
          style={({ pressed }) => ({
            flex: 1,
            alignItems: "center",
            opacity: pressed ? 0.75 : 1,
          })}
        >
          <View
            style={{
              width: 46,
              height: 46,
              borderRadius: brand.radii.md,
              backgroundColor: bg,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 7,
            }}
          >
            <Icon size={20} color={color} strokeWidth={2.1} />
          </View>
          <Text
            style={{
              fontSize: 12,
              color: brand.colors.textPrimary,
              fontFamily: brand.typography.fontFamily.semibold,
            }}
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
