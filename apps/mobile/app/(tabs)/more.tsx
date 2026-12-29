import React from "react";
import { ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { LogOut, ShieldCheck, User } from "lucide-react-native";
import { formatPakistaniMobileDisplay } from "@ubank/shared";
import { brand } from "@ubank/theme";
import { Button } from "../../src/components/Button";
import { Wordmark } from "../../src/components/Wordmark";
import { useAuth } from "../../src/features/auth/auth.context";

export default function MoreTab() {
  const router = useRouter();
  const { user, signOut } = useAuth();

  const handleLogout = async () => {
    await signOut();
    router.replace("/(auth)/login");
  };

  return (
    <View style={{ flex: 1, backgroundColor: brand.colors.canvas }}>
      <View
        style={{
          backgroundColor: brand.colors.navy,
          paddingTop: 56,
          paddingBottom: 24,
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
          Account &amp; Settings
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <View
          style={{
            backgroundColor: brand.colors.surface,
            borderRadius: brand.radii.lg,
            padding: 18,
            borderWidth: 1,
            borderColor: brand.colors.border,
          }}
        >
          <View className="flex-row items-center gap-3 mb-4">
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: brand.radii.pill,
                backgroundColor: brand.colors.navySoft,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <User size={22} color={brand.colors.navy} />
            </View>
            <View className="flex-1">
              <Text
                style={{
                  fontSize: 16,
                  color: brand.colors.textPrimary,
                  fontFamily: brand.typography.fontFamily.bold,
                }}
              >
                {user?.fullName ?? "Customer"}
              </Text>
              <View className="flex-row items-center gap-1 mt-0.5">
                <ShieldCheck size={13} color={brand.colors.limeDark} />
                <Text
                  style={{
                    fontSize: 12,
                    color: brand.colors.limeDark,
                    fontFamily: brand.typography.fontFamily.semibold,
                  }}
                >
                  KYC Verified
                </Text>
              </View>
            </View>
          </View>

          {[
            { label: "Mobile / Raast ID", value: user ? formatPakistaniMobileDisplay(user.mobile) : "-" },
            { label: "Email", value: user?.email ?? "-" },
            { label: "CNIC", value: user?.cnic ?? "-" },
          ].map((item) => (
            <View
              key={item.label}
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                paddingVertical: 10,
                borderTopWidth: 1,
                borderTopColor: brand.colors.border,
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  color: brand.colors.textMuted,
                  fontFamily: brand.typography.fontFamily.medium,
                }}
              >
                {item.label}
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  color: brand.colors.textPrimary,
                  fontFamily: brand.typography.fontFamily.semibold,
                }}
              >
                {item.value}
              </Text>
            </View>
          ))}
        </View>

        <Button
          testID="logout-btn"
          label="Log Out"
          variant="danger"
          onPress={handleLogout}
          leftIcon={<LogOut size={17} color={brand.colors.danger} />}
          fullWidth
        />

        <View className="items-center mt-4 opacity-70">
          <Wordmark variant="dark" size="sm" showTag />
          <Text
            style={{
              fontSize: 11,
              color: brand.colors.textMuted,
              fontFamily: brand.typography.fontFamily.regular,
              marginTop: 4,
            }}
          >
            v0.1.0
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
