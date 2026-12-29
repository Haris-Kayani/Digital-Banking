import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft, KeyRound } from "lucide-react-native";
import { brand } from "@ubank/theme";
import { Button } from "../../src/components/Button";

export default function ForgotMpinScreen() {
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: brand.colors.canvas }}>
      <View
        style={{
          backgroundColor: brand.colors.navy,
          paddingTop: 54,
          paddingBottom: 24,
          paddingHorizontal: 20,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={{
            width: 36,
            height: 36,
            borderRadius: brand.radii.pill,
            backgroundColor: brand.colors.glassBg,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ArrowLeft size={18} color={brand.colors.textOnNavy} />
        </Pressable>
        <Text
          style={{
            fontSize: 19,
            color: brand.colors.textOnNavy,
            fontFamily: brand.typography.fontFamily.bold,
          }}
        >
          Reset MPIN
        </Text>
      </View>

      <View className="flex-1 items-center justify-center px-8">
        <View
          style={{
            width: 68,
            height: 68,
            borderRadius: 22,
            backgroundColor: brand.colors.navySoft,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 16,
          }}
        >
          <KeyRound size={30} color={brand.colors.navy} />
        </View>
        <Text
          style={{
            fontSize: 18,
            color: brand.colors.textPrimary,
            fontFamily: brand.typography.fontFamily.bold,
            textAlign: "center",
          }}
        >
          MPIN Recovery Coming Soon
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: brand.colors.textSecondary,
            fontFamily: brand.typography.fontFamily.regular,
            textAlign: "center",
            marginTop: 8,
            marginBottom: 24,
            lineHeight: 20,
          }}
        >
          Self-service CNIC + OTP MPIN reset will be added in the next update. Contact{" "}
          {brand.identity.supportEmail} for assistance.
        </Text>
        <Button label="Back to Sign In" onPress={() => router.back()} />
      </View>
    </View>
  );
}
