import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as LocalAuthentication from "expo-local-authentication";
import { useRouter } from "expo-router";
import { Lock, ShieldCheck } from "lucide-react-native";
import { loginSchema } from "@ubank/shared";
import { brand } from "@ubank/theme";
import { Button } from "../../src/components/Button";
import { MpinPad } from "../../src/components/MpinPad";
import { Wordmark } from "../../src/components/Wordmark";
import { authApi } from "../../src/features/auth/auth.api";
import { useAuth } from "../../src/features/auth/auth.context";
import { formatMobileInput } from "../../src/lib/formatters";
import { tokenStorage } from "../../src/lib/storage";

export default function LoginScreen() {
  const router = useRouter();
  const { signInWithSession } = useAuth();

  const [mobileDisplay, setMobileDisplay] = useState("300-1234567");
  const [mpin, setMpin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    tokenStorage.getLastMobile().then((saved) => {
      if (saved) setMobileDisplay(formatMobileInput(saved));
    });
  }, []);

  const handleLogin = async (pinOverride?: string) => {
    const activePin = pinOverride ?? mpin;
    setError(null);

    const parsed = loginSchema.safeParse({
      mobile: `+92${mobileDisplay.replace(/[^\d]/g, "")}`,
      mpin: activePin,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your mobile number and 4-digit MPIN");
      return;
    }

    setSubmitting(true);
    try {
      const session = await authApi.login(parsed.data);
      await signInWithSession(session);
      router.replace("/(tabs)/home");
    } catch (err) {
      setMpin("");
      setError(err instanceof Error ? err.message : "Could not sign in");
    } finally {
      setSubmitting(false);
    }
  };

  const handleMpinChange = (next: string) => {
    setError(null);
    setMpin(next);
    if (next.length === 4) {
      handleLogin(next);
    }
  };

  const handleBiometric = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: `Unlock ${brand.identity.appName}`,
      });
      if (result.success) {
        setError("Biometric verified. Enter your MPIN once to link this device.");
      }
    } catch {
      // ignore cancelled biometric prompt
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: brand.colors.canvas }}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 28 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Curved Navy Hero */}
        <LinearGradient
          colors={[brand.gradients.hero[0], brand.gradients.hero[1]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingTop: 56,
            paddingBottom: 38,
            paddingHorizontal: 22,
            borderBottomLeftRadius: 32,
            borderBottomRightRadius: 32,
            overflow: "hidden",
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: -50,
              right: -30,
              width: 190,
              height: 190,
              borderRadius: 95,
              backgroundColor: brand.colors.heroSheen,
            }}
          />

          <Wordmark variant="light" size="lg" showTag />

          <Text
            style={{
              fontSize: 22,
              color: brand.colors.textOnNavy,
              fontFamily: brand.typography.fontFamily.bold,
              marginTop: 18,
            }}
          >
            Welcome back
          </Text>
          <Text
            style={{
              fontSize: 13,
              color: brand.colors.textOnNavyMuted,
              fontFamily: brand.typography.fontFamily.regular,
              marginTop: 4,
            }}
          >
            Enter your mobile number and 4-digit MPIN to continue
          </Text>
        </LinearGradient>

        {/* Elevated Auth Card */}
        <View
          style={{
            marginHorizontal: 20,
            marginTop: -22,
            backgroundColor: brand.colors.surface,
            borderRadius: brand.radii.xl,
            padding: 20,
            borderWidth: 1,
            borderColor: brand.colors.border,
            shadowColor: brand.colors.navyDark,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.07,
            shadowRadius: 16,
            elevation: 4,
          }}
        >
          {/* Mobile Number Field */}
          <Text
            style={{
              fontSize: 12,
              color: brand.colors.textSecondary,
              fontFamily: brand.typography.fontFamily.semibold,
              marginBottom: 6,
            }}
          >
            Pakistani Mobile Number
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: brand.colors.canvas,
              borderRadius: brand.radii.md,
              borderWidth: 1,
              borderColor: brand.colors.borderStrong,
              paddingHorizontal: 14,
              height: 50,
              marginBottom: 18,
            }}
          >
            <Text
              style={{
                fontSize: 15,
                color: brand.colors.navy,
                fontFamily: brand.typography.fontFamily.bold,
                marginRight: 8,
              }}
            >
              +92
            </Text>
            <View
              style={{
                width: 1,
                height: 20,
                backgroundColor: brand.colors.borderStrong,
                marginRight: 10,
              }}
            />
            <TextInput
              testID="login-mobile-input"
              value={mobileDisplay}
              onChangeText={(text) => {
                setError(null);
                setMobileDisplay(formatMobileInput(text));
              }}
              placeholder="300-1234567"
              placeholderTextColor={brand.colors.textMuted}
              keyboardType="phone-pad"
              maxLength={11}
              style={{
                flex: 1,
                fontSize: 15,
                color: brand.colors.textPrimary,
                fontFamily: brand.typography.fontFamily.semibold,
                fontVariant: ["tabular-nums"],
              }}
            />
            <ShieldCheck size={17} color={brand.colors.lime} />
          </View>

          {/* MPIN label + Forgot link */}
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-1.5">
              <Lock size={14} color={brand.colors.textSecondary} />
              <Text
                style={{
                  fontSize: 12,
                  color: brand.colors.textSecondary,
                  fontFamily: brand.typography.fontFamily.semibold,
                }}
              >
                4-Digit MPIN
              </Text>
            </View>
            <Pressable onPress={() => router.push("/(auth)/forgot-mpin")}>
              <Text
                style={{
                  fontSize: 12,
                  color: brand.colors.navy,
                  fontFamily: brand.typography.fontFamily.bold,
                }}
              >
                Forgot MPIN?
              </Text>
            </Pressable>
          </View>

          {error ? (
            <View
              style={{
                backgroundColor: brand.colors.dangerSoft,
                borderRadius: brand.radii.sm,
                paddingVertical: 9,
                paddingHorizontal: 12,
                marginBottom: 14,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  color: brand.colors.danger,
                  fontFamily: brand.typography.fontFamily.semibold,
                }}
              >
                {error}
              </Text>
            </View>
          ) : null}

          <MpinPad
            value={mpin}
            onChange={handleMpinChange}
            disabled={submitting}
            showBiometric
            onBiometricPress={handleBiometric}
          />

          <View className="mt-4">
            <Button
              testID="login-submit-btn"
              label={submitting ? "Signing in..." : "Sign In"}
              onPress={() => handleLogin()}
              loading={submitting}
              disabled={mpin.length < 4}
              fullWidth
            />
          </View>
        </View>

        {/* Create Account Footer */}
        <View className="flex-row items-center justify-center mt-6 gap-1.5">
          <Text
            style={{
              fontSize: 14,
              color: brand.colors.textSecondary,
              fontFamily: brand.typography.fontFamily.regular,
            }}
          >
            New to {brand.identity.wordmark}?
          </Text>
          <Pressable
            testID="goto-signup-btn"
            onPress={() => router.push("/(auth)/signup")}
          >
            <Text
              style={{
                fontSize: 14,
                color: brand.colors.navy,
                fontFamily: brand.typography.fontFamily.bold,
              }}
            >
              Create Account
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
