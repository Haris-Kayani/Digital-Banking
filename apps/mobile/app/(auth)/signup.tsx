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
import { useRouter } from "expo-router";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react-native";
import {
  formatCnic,
  signupCompleteSchema,
  signupStartSchema,
  signupVerifyOtpSchema,
} from "@ubank/shared";
import { brand } from "@ubank/theme";
import { Button } from "../../src/components/Button";
import { OtpInput } from "../../src/components/OtpInput";
import { Wordmark } from "../../src/components/Wordmark";
import { authApi } from "../../src/features/auth/auth.api";
import { useAuth } from "../../src/features/auth/auth.context";
import { formatMobileInput } from "../../src/lib/formatters";

type Step = 1 | 2 | 3;

const STEP_META: Record<Step, { title: string; subtitle: string }> = {
  1: {
    title: "Verify your identity",
    subtitle: "Enter your Pakistani mobile number and NADRA CNIC details",
  },
  2: {
    title: "Enter 6-digit OTP",
    subtitle: "We sent a one-time verification code to your mobile number",
  },
  3: {
    title: "Complete your profile",
    subtitle: "Set your name, email, and 4-digit MPIN to open your PKR account",
  },
};

export default function SignupScreen() {
  const router = useRouter();
  const { signInWithSession } = useAuth();

  const [step, setStep] = useState<Step>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1
  const [mobileDisplay, setMobileDisplay] = useState("");
  const [cnic, setCnic] = useState("");
  const [cnicIssueDate, setCnicIssueDate] = useState("2022-05-10");
  const [normalizedMobile, setNormalizedMobile] = useState("");

  // Step 2
  const [otp, setOtp] = useState("");
  const [resendSeconds, setResendSeconds] = useState(60);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [verificationToken, setVerificationToken] = useState("");

  // Step 3
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mpin, setMpin] = useState("");
  const [confirmMpin, setConfirmMpin] = useState("");

  useEffect(() => {
    if (step !== 2 || resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, resendSeconds]);

  const handleStep1 = async () => {
    setError(null);
    const parsed = signupStartSchema.safeParse({
      mobile: `+92${mobileDisplay.replace(/[^\d]/g, "")}`,
      cnic,
      cnicIssueDate,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your identity details");
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.startSignup(parsed.data);
      setNormalizedMobile(parsed.data.mobile);
      setDevOtpHint(res.devOtpHint ?? null);
      setResendSeconds(60);
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start sign up");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendSeconds > 0 || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await authApi.startSignup({
        mobile: normalizedMobile,
        cnic,
        cnicIssueDate,
      });
      setDevOtpHint(res.devOtpHint ?? null);
      setResendSeconds(60);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend OTP");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStep2 = async () => {
    setError(null);
    const parsed = signupVerifyOtpSchema.safeParse({
      mobile: normalizedMobile,
      otp,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter the 6-digit OTP");
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.verifyOtp(parsed.data);
      setVerificationToken(res.verificationToken);
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP verification failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStep3 = async () => {
    setError(null);
    if (mpin !== confirmMpin) {
      setError("MPIN and Confirm MPIN do not match");
      return;
    }

    const parsed = signupCompleteSchema.safeParse({
      mobile: normalizedMobile,
      verificationToken,
      fullName,
      email,
      mpin,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your profile details");
      return;
    }

    setSubmitting(true);
    try {
      const session = await authApi.completeSignup(parsed.data);
      await signInWithSession(session);
      router.replace("/(tabs)/home");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete registration");
    } finally {
      setSubmitting(false);
    }
  };

  const progressWidth = step === 1 ? "33.3%" : step === 2 ? "66.6%" : "100%";
  const meta = STEP_META[step];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: brand.colors.canvas }}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[brand.gradients.hero[0], brand.gradients.hero[1]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingTop: 52,
            paddingBottom: 34,
            paddingHorizontal: 20,
            borderBottomLeftRadius: 30,
            borderBottomRightRadius: 30,
          }}
        >
          <View className="flex-row items-center justify-between mb-5">
            <Pressable
              onPress={() => (step === 1 ? router.back() : setStep((step - 1) as Step))}
              style={{
                width: 38,
                height: 38,
                borderRadius: brand.radii.pill,
                backgroundColor: brand.colors.glassBg,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ArrowLeft size={19} color={brand.colors.textOnNavy} />
            </Pressable>
            <Wordmark variant="light" size="sm" />
            <Text
              style={{
                fontSize: 12,
                color: brand.colors.textOnNavyMuted,
                fontFamily: brand.typography.fontFamily.bold,
              }}
            >
              Step {step} of 3
            </Text>
          </View>

          {/* Slim lime-green progress bar */}
          <View
            style={{
              height: 4,
              borderRadius: brand.radii.pill,
              backgroundColor: brand.colors.glassBg,
              overflow: "hidden",
              marginBottom: 18,
            }}
          >
            <View
              style={{
                width: progressWidth,
                height: "100%",
                backgroundColor: brand.colors.lime,
                borderRadius: brand.radii.pill,
              }}
            />
          </View>

          <Text
            style={{
              fontSize: 21,
              color: brand.colors.textOnNavy,
              fontFamily: brand.typography.fontFamily.bold,
            }}
          >
            {meta.title}
          </Text>
          <Text
            style={{
              fontSize: 13,
              color: brand.colors.textOnNavyMuted,
              fontFamily: brand.typography.fontFamily.regular,
              marginTop: 4,
            }}
          >
            {meta.subtitle}
          </Text>
        </LinearGradient>

        <View
          style={{
            marginHorizontal: 20,
            marginTop: -18,
            backgroundColor: brand.colors.surface,
            borderRadius: brand.radii.xl,
            padding: 20,
            borderWidth: 1,
            borderColor: brand.colors.border,
            shadowColor: brand.colors.navyDark,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.06,
            shadowRadius: 16,
            elevation: 4,
          }}
        >
          {error ? (
            <View
              style={{
                backgroundColor: brand.colors.dangerSoft,
                borderRadius: brand.radii.sm,
                paddingVertical: 10,
                paddingHorizontal: 12,
                marginBottom: 16,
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

          {step === 1 ? (
            <View className="gap-4">
              <View>
                <Text
                  style={{
                    fontSize: 12,
                    color: brand.colors.textSecondary,
                    fontFamily: brand.typography.fontFamily.semibold,
                    marginBottom: 6,
                  }}
                >
                  Mobile Number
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
                    testID="signup-mobile-input"
                    value={mobileDisplay}
                    onChangeText={(t) => setMobileDisplay(formatMobileInput(t))}
                    placeholder="301-5551234"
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
                </View>
              </View>

              <View>
                <Text
                  style={{
                    fontSize: 12,
                    color: brand.colors.textSecondary,
                    fontFamily: brand.typography.fontFamily.semibold,
                    marginBottom: 6,
                  }}
                >
                  CNIC Number (NADRA)
                </Text>
                <TextInput
                  testID="signup-cnic-input"
                  value={cnic}
                  onChangeText={(t) => setCnic(formatCnic(t))}
                  placeholder="61101-1234567-1"
                  placeholderTextColor={brand.colors.textMuted}
                  keyboardType="number-pad"
                  maxLength={15}
                  style={{
                    backgroundColor: brand.colors.canvas,
                    borderRadius: brand.radii.md,
                    borderWidth: 1,
                    borderColor: brand.colors.borderStrong,
                    paddingHorizontal: 14,
                    height: 50,
                    fontSize: 15,
                    color: brand.colors.textPrimary,
                    fontFamily: brand.typography.fontFamily.semibold,
                    fontVariant: ["tabular-nums"],
                  }}
                />
              </View>

              <View>
                <Text
                  style={{
                    fontSize: 12,
                    color: brand.colors.textSecondary,
                    fontFamily: brand.typography.fontFamily.semibold,
                    marginBottom: 6,
                  }}
                >
                  CNIC Issue Date (YYYY-MM-DD)
                </Text>
                <TextInput
                  testID="signup-issue-date-input"
                  value={cnicIssueDate}
                  onChangeText={setCnicIssueDate}
                  placeholder="2022-05-10"
                  placeholderTextColor={brand.colors.textMuted}
                  maxLength={10}
                  style={{
                    backgroundColor: brand.colors.canvas,
                    borderRadius: brand.radii.md,
                    borderWidth: 1,
                    borderColor: brand.colors.borderStrong,
                    paddingHorizontal: 14,
                    height: 50,
                    fontSize: 15,
                    color: brand.colors.textPrimary,
                    fontFamily: brand.typography.fontFamily.semibold,
                    fontVariant: ["tabular-nums"],
                  }}
                />
              </View>

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  backgroundColor: brand.colors.limeSoft,
                  padding: 12,
                  borderRadius: brand.radii.md,
                }}
              >
                <ShieldCheck size={18} color={brand.colors.limeDark} />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 12,
                    color: brand.colors.textSecondary,
                    fontFamily: brand.typography.fontFamily.medium,
                  }}
                >
                  Your mobile number becomes your instant Raast ID once verified.
                </Text>
              </View>

              <Button
                testID="signup-step1-next"
                label="Continue"
                onPress={handleStep1}
                loading={submitting}
                fullWidth
              />
            </View>
          ) : null}

          {step === 2 ? (
            <View className="gap-5">
              <Text
                style={{
                  fontSize: 13,
                  color: brand.colors.textSecondary,
                  fontFamily: brand.typography.fontFamily.medium,
                }}
              >
                Code sent to{" "}
                <Text
                  style={{
                    color: brand.colors.navy,
                    fontFamily: brand.typography.fontFamily.bold,
                  }}
                >
                  {normalizedMobile}
                </Text>
              </Text>

              <OtpInput value={otp} onChange={setOtp} />

              {devOtpHint ? (
                <View
                  style={{
                    backgroundColor: brand.colors.navySoft,
                    borderRadius: brand.radii.sm,
                    paddingVertical: 8,
                    paddingHorizontal: 12,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      color: brand.colors.navy,
                      fontFamily: brand.typography.fontFamily.semibold,
                    }}
                  >
                    Development mode OTP: {devOtpHint}
                  </Text>
                </View>
              ) : null}

              <View className="flex-row items-center justify-between">
                <Text
                  style={{
                    fontSize: 13,
                    color: brand.colors.textMuted,
                    fontFamily: brand.typography.fontFamily.regular,
                  }}
                >
                  Didn&apos;t receive the code?
                </Text>
                <Pressable onPress={handleResendOtp} disabled={resendSeconds > 0}>
                  <Text
                    style={{
                      fontSize: 13,
                      color: resendSeconds > 0 ? brand.colors.textMuted : brand.colors.navy,
                      fontFamily: brand.typography.fontFamily.bold,
                    }}
                  >
                    {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : "Resend OTP"}
                  </Text>
                </Pressable>
              </View>

              <Button
                testID="signup-step2-next"
                label="Verify & Continue"
                onPress={handleStep2}
                loading={submitting}
                disabled={otp.length < 6}
                fullWidth
              />
            </View>
          ) : null}

          {step === 3 ? (
            <View className="gap-4">
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  backgroundColor: brand.colors.limeSoft,
                  padding: 10,
                  borderRadius: brand.radii.sm,
                }}
              >
                <CheckCircle2 size={16} color={brand.colors.limeDark} />
                <Text
                  style={{
                    fontSize: 12,
                    color: brand.colors.limeDark,
                    fontFamily: brand.typography.fontFamily.bold,
                  }}
                >
                  Mobile number verified
                </Text>
              </View>

              <View>
                <Text
                  style={{
                    fontSize: 12,
                    color: brand.colors.textSecondary,
                    fontFamily: brand.typography.fontFamily.semibold,
                    marginBottom: 6,
                  }}
                >
                  Full Name
                </Text>
                <TextInput
                  testID="signup-fullname-input"
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Ayesha Siddiqui"
                  placeholderTextColor={brand.colors.textMuted}
                  style={{
                    backgroundColor: brand.colors.canvas,
                    borderRadius: brand.radii.md,
                    borderWidth: 1,
                    borderColor: brand.colors.borderStrong,
                    paddingHorizontal: 14,
                    height: 48,
                    fontSize: 15,
                    color: brand.colors.textPrimary,
                    fontFamily: brand.typography.fontFamily.medium,
                  }}
                />
              </View>

              <View>
                <Text
                  style={{
                    fontSize: 12,
                    color: brand.colors.textSecondary,
                    fontFamily: brand.typography.fontFamily.semibold,
                    marginBottom: 6,
                  }}
                >
                  Email Address
                </Text>
                <TextInput
                  testID="signup-email-input"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="ayesha@example.pk"
                  placeholderTextColor={brand.colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={{
                    backgroundColor: brand.colors.canvas,
                    borderRadius: brand.radii.md,
                    borderWidth: 1,
                    borderColor: brand.colors.borderStrong,
                    paddingHorizontal: 14,
                    height: 48,
                    fontSize: 15,
                    color: brand.colors.textPrimary,
                    fontFamily: brand.typography.fontFamily.medium,
                  }}
                />
              </View>

              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Text
                    style={{
                      fontSize: 12,
                      color: brand.colors.textSecondary,
                      fontFamily: brand.typography.fontFamily.semibold,
                      marginBottom: 6,
                    }}
                  >
                    4-Digit MPIN
                  </Text>
                  <TextInput
                    testID="signup-mpin-input"
                    value={mpin}
                    onChangeText={(t) => setMpin(t.replace(/[^\d]/g, "").slice(0, 4))}
                    placeholder="••••"
                    placeholderTextColor={brand.colors.textMuted}
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={4}
                    style={{
                      backgroundColor: brand.colors.canvas,
                      borderRadius: brand.radii.md,
                      borderWidth: 1,
                      borderColor: brand.colors.borderStrong,
                      paddingHorizontal: 14,
                      height: 48,
                      fontSize: 18,
                      letterSpacing: 6,
                      color: brand.colors.textPrimary,
                      fontFamily: brand.typography.fontFamily.bold,
                    }}
                  />
                </View>

                <View className="flex-1">
                  <Text
                    style={{
                      fontSize: 12,
                      color: brand.colors.textSecondary,
                      fontFamily: brand.typography.fontFamily.semibold,
                      marginBottom: 6,
                    }}
                  >
                    Confirm MPIN
                  </Text>
                  <TextInput
                    testID="signup-confirm-mpin-input"
                    value={confirmMpin}
                    onChangeText={(t) => setConfirmMpin(t.replace(/[^\d]/g, "").slice(0, 4))}
                    placeholder="••••"
                    placeholderTextColor={brand.colors.textMuted}
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={4}
                    style={{
                      backgroundColor: brand.colors.canvas,
                      borderRadius: brand.radii.md,
                      borderWidth: 1,
                      borderColor: brand.colors.borderStrong,
                      paddingHorizontal: 14,
                      height: 48,
                      fontSize: 18,
                      letterSpacing: 6,
                      color: brand.colors.textPrimary,
                      fontFamily: brand.typography.fontFamily.bold,
                    }}
                  />
                </View>
              </View>

              <Button
                testID="signup-complete-btn"
                label="Open My Account"
                onPress={handleStep3}
                loading={submitting}
                fullWidth
              />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
