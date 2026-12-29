import React, { useCallback, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { CheckCircle2, TrendingUp } from "lucide-react-native";
import {
  formatPkr,
  pkrToPaisa,
  type SavingsPotItem,
  type TransactionItem,
} from "@ubank/shared";
import { brand } from "@ubank/theme";
import { AmountText } from "../../src/components/AmountText";
import { BalanceCard } from "../../src/components/BalanceCard";
import { BottomSheet } from "../../src/components/BottomSheet";
import { Button } from "../../src/components/Button";
import { NewPotCard, PotCard } from "../../src/components/PotCard";
import { QuickActions, type QuickActionKey } from "../../src/components/QuickActions";
import { TransactionRow } from "../../src/components/TransactionRow";
import { Wordmark } from "../../src/components/Wordmark";
import { useAccountData } from "../../src/features/accounts/useAccount";
import { useAuth } from "../../src/features/auth/auth.context";
import { potsApi } from "../../src/features/pots/pots.api";
import { usePots } from "../../src/features/pots/usePots";
import { formatTransactionDate } from "../../src/lib/formatters";

const QUICK_AMOUNTS_PKR = [1000, 2500, 5000, 10000] as const;

export default function HomeScreen() {
  const { user } = useAuth();
  const { account, transactions, reload: reloadAccount } = useAccountData();
  const { pots, reload: reloadPots } = usePots();

  const [refreshing, setRefreshing] = useState(false);
  const [balanceMasked, setBalanceMasked] = useState(false);

  // Sheets
  const [stubSheet, setStubSheet] = useState<{ title: string; body: string } | null>(null);
  const [selectedTx, setSelectedTx] = useState<TransactionItem | null>(null);

  // Pot Top-Up Sheet
  const [activePot, setActivePot] = useState<SavingsPotItem | null>(null);
  const [topUpPkr, setTopUpPkr] = useState("2500");
  const [topUpError, setTopUpError] = useState<string | null>(null);
  const [topUpLoading, setTopUpLoading] = useState(false);

  // Create Pot Sheet
  const [createPotOpen, setCreatePotOpen] = useState(false);
  const [newPotName, setNewPotName] = useState("");
  const [newPotTargetPkr, setNewPotTargetPkr] = useState("50000");
  const [newPotIcon, setNewPotIcon] = useState<SavingsPotItem["icon"]>("sparkles");
  const [createPotError, setCreatePotError] = useState<string | null>(null);
  const [createPotLoading, setCreatePotLoading] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([reloadAccount(), reloadPots()]);
    setRefreshing(false);
  }, [reloadAccount, reloadPots]);

  const handleQuickAction = (action: QuickActionKey) => {
    const map: Record<QuickActionKey, { title: string; body: string }> = {
      raast: {
        title: "Raast Instant Transfer",
        body: "Send PKR instantly to any Pakistani bank account or Raast ID with zero fee. Coming in the next milestone.",
      },
      bills: {
        title: "Utility & Bill Payments",
        body: "Pay IESCO, LESCO, SNGPL, PTCL Flash Fiber, and education challans in one tap. Coming in the next milestone.",
      },
      topup: {
        title: "Mobile Load & Bundles",
        body: "Recharge Jazz, Zong, Telenor, and Ufone prepaid or postpaid numbers. Coming in the next milestone.",
      },
      qr: {
        title: "Scan Raast QR",
        body: "Scan merchant QR codes across Pakistan for instant checkout. Coming in the next milestone.",
      },
    };
    setStubSheet(map[action]);
  };

  const handleTopUpPot = async () => {
    if (!activePot) return;
    setTopUpError(null);
    const amountNum = Number(topUpPkr.replace(/[^\d.]/g, ""));
    if (!Number.isFinite(amountNum) || amountNum < 10) {
      setTopUpError("Enter an amount of at least PKR 10");
      return;
    }

    setTopUpLoading(true);
    try {
      await potsApi.topUp(activePot.id, {
        amountPaisa: pkrToPaisa(amountNum).toString(),
      });
      await Promise.all([reloadAccount(), reloadPots()]);
      setActivePot(null);
    } catch (err) {
      setTopUpError(err instanceof Error ? err.message : "Could not complete top-up");
    } finally {
      setTopUpLoading(false);
    }
  };

  const handleCreatePot = async () => {
    setCreatePotError(null);
    const targetNum = Number(newPotTargetPkr.replace(/[^\d.]/g, ""));
    if (newPotName.trim().length < 2) {
      setCreatePotError("Give your pot a name (at least 2 characters)");
      return;
    }
    if (!Number.isFinite(targetNum) || targetNum < 100) {
      setCreatePotError("Target goal must be at least PKR 100");
      return;
    }

    setCreatePotLoading(true);
    try {
      await potsApi.create({
        name: newPotName.trim(),
        targetAmountPaisa: pkrToPaisa(targetNum).toString(),
        icon: newPotIcon,
      });
      await reloadPots();
      setNewPotName("");
      setCreatePotOpen(false);
    } catch (err) {
      setCreatePotError(err instanceof Error ? err.message : "Could not create savings pot");
    } finally {
      setCreatePotLoading(false);
    }
  };

  const incomingBig = BigInt(account?.monthlyIncomingPaisa ?? "0");
  const spentBig = BigInt(account?.monthlySpentPaisa ?? "0");
  const spendRatio =
    incomingBig > 0n ? Math.min(100, Number((spentBig * 100n) / incomingBig)) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: brand.colors.canvas }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={brand.colors.navy}
          />
        }
      >
        <BalanceCard
          fullName={user?.fullName ?? "Customer"}
          account={account}
          balanceMasked={balanceMasked}
          onToggleMask={() => setBalanceMasked((v) => !v)}
          onPressAddMoney={() =>
            setStubSheet({
              title: "Add Money to UBank",
              body: "Fund your account via Raast IBFT using your IBAN or mobile number. Instant 1Link top-ups are coming soon.",
            })
          }
          onPressSend={() =>
            setStubSheet({
              title: "Send Money",
              body: "Transfer to any Raast ID, IBAN, or UBank contact with instant shareable receipts. Coming in the next milestone.",
            })
          }
          onPressNotifications={() =>
            setStubSheet({
              title: "Notifications",
              body: "You're all caught up! Real-time transaction alerts will appear here.",
            })
          }
        />

        <QuickActions onSelect={handleQuickAction} />

        {/* Monthly Spend Pulse */}
        <View
          style={{
            marginHorizontal: 20,
            marginTop: 18,
            backgroundColor: brand.colors.surface,
            borderRadius: brand.radii.lg,
            padding: 16,
            borderWidth: 1,
            borderColor: brand.colors.border,
          }}
        >
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2">
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: brand.radii.sm,
                  backgroundColor: brand.colors.navySoft,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <TrendingUp size={15} color={brand.colors.navy} />
              </View>
              <Text
                style={{
                  fontSize: 13,
                  color: brand.colors.textPrimary,
                  fontFamily: brand.typography.fontFamily.bold,
                }}
              >
                Monthly Pulse
              </Text>
            </View>
            <Text
              style={{
                fontSize: 12,
                color: brand.colors.textMuted,
                fontFamily: brand.typography.fontFamily.medium,
              }}
            >
              {spendRatio}% of inflows moved
            </Text>
          </View>

          <View className="flex-row justify-between mb-2">
            <Text
              style={{
                fontSize: 12,
                color: brand.colors.limeDark,
                fontFamily: brand.typography.fontFamily.bold,
                fontVariant: ["tabular-nums"],
              }}
            >
              In: {formatPkr(incomingBig)}
            </Text>
            <Text
              style={{
                fontSize: 12,
                color: brand.colors.textSecondary,
                fontFamily: brand.typography.fontFamily.semibold,
                fontVariant: ["tabular-nums"],
              }}
            >
              Out: {formatPkr(spentBig)}
            </Text>
          </View>

          <View
            style={{
              height: 6,
              borderRadius: brand.radii.pill,
              backgroundColor: brand.colors.canvas,
              overflow: "hidden",
            }}
          >
            <View
              style={{
                width: `${Math.max(4, spendRatio)}%`,
                height: "100%",
                backgroundColor: brand.colors.navy,
                borderRadius: brand.radii.pill,
              }}
            />
          </View>
        </View>

        {/* Savings Pots Strip */}
        <View className="mt-6">
          <View className="flex-row items-center justify-between px-5 mb-3">
            <Text
              style={{
                fontSize: 16,
                color: brand.colors.textPrimary,
                fontFamily: brand.typography.fontFamily.bold,
              }}
            >
              Savings Pots
            </Text>
            <Pressable onPress={() => setCreatePotOpen(true)}>
              <Text
                style={{
                  fontSize: 13,
                  color: brand.colors.navy,
                  fontFamily: brand.typography.fontFamily.bold,
                }}
              >
                + New Pot
              </Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
          >
            {pots.map((pot) => (
              <PotCard
                key={pot.id}
                pot={pot}
                onPressTopUp={(selected) => {
                  setTopUpError(null);
                  setTopUpPkr("2500");
                  setActivePot(selected);
                }}
              />
            ))}
            <NewPotCard onPress={() => setCreatePotOpen(true)} />
          </ScrollView>
        </View>

        {/* Recent Activity */}
        <View className="mt-6 px-5">
          <View className="flex-row items-center justify-between mb-3">
            <Text
              style={{
                fontSize: 16,
                color: brand.colors.textPrimary,
                fontFamily: brand.typography.fontFamily.bold,
              }}
            >
              Recent Activity
            </Text>
            <Text
              style={{
                fontSize: 12,
                color: brand.colors.textMuted,
                fontFamily: brand.typography.fontFamily.medium,
              }}
            >
              {transactions.length} entries
            </Text>
          </View>

          <View
            style={{
              backgroundColor: brand.colors.surface,
              borderRadius: brand.radii.lg,
              borderWidth: 1,
              borderColor: brand.colors.border,
              overflow: "hidden",
            }}
          >
            {transactions.length === 0 ? (
              <View className="py-10 items-center">
                <Text
                  style={{
                    fontSize: 13,
                    color: brand.colors.textMuted,
                    fontFamily: brand.typography.fontFamily.medium,
                  }}
                >
                  No transactions yet
                </Text>
              </View>
            ) : (
              transactions.map((tx, idx) => (
                <TransactionRow
                  key={tx.id}
                  transaction={tx}
                  onPress={setSelectedTx}
                  isLast={idx === transactions.length - 1}
                />
              ))
            )}
          </View>
        </View>
      </ScrollView>

      {/* Top Up Pot Bottom Sheet */}
      <BottomSheet
        visible={Boolean(activePot)}
        onClose={() => setActivePot(null)}
        title={activePot ? `Top Up ${activePot.name}` : "Top Up Pot"}
        subtitle={
          activePot
            ? `Saved ${formatPkr(activePot.balancePaisa)} of ${formatPkr(activePot.targetAmountPaisa)}`
            : undefined
        }
      >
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
              Amount (PKR)
            </Text>
            <TextInput
              testID="pot-topup-amount-input"
              value={topUpPkr}
              onChangeText={setTopUpPkr}
              keyboardType="numeric"
              placeholder="2500"
              placeholderTextColor={brand.colors.textMuted}
              style={{
                backgroundColor: brand.colors.canvas,
                borderRadius: brand.radii.md,
                borderWidth: 1,
                borderColor: brand.colors.borderStrong,
                paddingHorizontal: 14,
                height: 50,
                fontSize: 18,
                color: brand.colors.textPrimary,
                fontFamily: brand.typography.fontFamily.extrabold,
                fontVariant: ["tabular-nums"],
              }}
            />
          </View>

          <View className="flex-row gap-2">
            {QUICK_AMOUNTS_PKR.map((amt) => {
              const selected = topUpPkr === String(amt);
              return (
                <Pressable
                  key={amt}
                  onPress={() => setTopUpPkr(String(amt))}
                  style={{
                    flex: 1,
                    paddingVertical: 9,
                    borderRadius: brand.radii.sm,
                    backgroundColor: selected ? brand.colors.navy : brand.colors.canvas,
                    borderWidth: 1,
                    borderColor: selected ? brand.colors.navy : brand.colors.borderStrong,
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      color: selected ? brand.colors.textOnNavy : brand.colors.textPrimary,
                      fontFamily: brand.typography.fontFamily.bold,
                    }}
                  >
                    +{amt.toLocaleString()}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {topUpError ? (
            <Text
              style={{
                fontSize: 12,
                color: brand.colors.danger,
                fontFamily: brand.typography.fontFamily.semibold,
              }}
            >
              {topUpError}
            </Text>
          ) : null}

          <Button
            testID="pot-topup-confirm-btn"
            label="Transfer to Pot"
            onPress={handleTopUpPot}
            loading={topUpLoading}
            fullWidth
          />
        </View>
      </BottomSheet>

      {/* Create New Pot Sheet */}
      <BottomSheet
        visible={createPotOpen}
        onClose={() => setCreatePotOpen(false)}
        title="Create Savings Pot"
        subtitle="Set aside money from your main PKR balance anytime"
      >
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
              Goal Name
            </Text>
            <TextInput
              testID="new-pot-name-input"
              value={newPotName}
              onChangeText={setNewPotName}
              placeholder="e.g. New MacBook, Umrah, Car"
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
              Target Amount (PKR)
            </Text>
            <TextInput
              testID="new-pot-target-input"
              value={newPotTargetPkr}
              onChangeText={setNewPotTargetPkr}
              keyboardType="numeric"
              placeholder="50000"
              placeholderTextColor={brand.colors.textMuted}
              style={{
                backgroundColor: brand.colors.canvas,
                borderRadius: brand.radii.md,
                borderWidth: 1,
                borderColor: brand.colors.borderStrong,
                paddingHorizontal: 14,
                height: 48,
                fontSize: 16,
                color: brand.colors.textPrimary,
                fontFamily: brand.typography.fontFamily.bold,
              }}
            />
          </View>

          <View className="flex-row gap-2">
            {(["shield", "plane", "home", "car", "sparkles"] as const).map((iconKey) => {
              const active = newPotIcon === iconKey;
              return (
                <Pressable
                  key={iconKey}
                  onPress={() => setNewPotIcon(iconKey)}
                  style={{
                    flex: 1,
                    paddingVertical: 8,
                    borderRadius: brand.radii.sm,
                    backgroundColor: active ? brand.colors.navySoft : brand.colors.canvas,
                    borderWidth: 1,
                    borderColor: active ? brand.colors.navy : brand.colors.border,
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      color: active ? brand.colors.navy : brand.colors.textSecondary,
                      fontFamily: brand.typography.fontFamily.bold,
                      textTransform: "capitalize",
                    }}
                  >
                    {iconKey}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {createPotError ? (
            <Text
              style={{
                fontSize: 12,
                color: brand.colors.danger,
                fontFamily: brand.typography.fontFamily.semibold,
              }}
            >
              {createPotError}
            </Text>
          ) : null}

          <Button
            testID="create-pot-submit-btn"
            label="Create Pot"
            onPress={handleCreatePot}
            loading={createPotLoading}
            fullWidth
          />
        </View>
      </BottomSheet>

      {/* Transaction Detail / Receipt Bottom Sheet */}
      <BottomSheet
        visible={Boolean(selectedTx)}
        onClose={() => setSelectedTx(null)}
        title="Transaction Receipt"
        subtitle={selectedTx ? formatTransactionDate(selectedTx.createdAt) : undefined}
      >
        {selectedTx ? (
          <View className="gap-4">
            <View
              style={{
                backgroundColor: brand.colors.canvas,
                borderRadius: brand.radii.lg,
                padding: 18,
                alignItems: "center",
                borderWidth: 1,
                borderColor: brand.colors.border,
              }}
            >
              <Wordmark variant="dark" size="sm" showTag />
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 5,
                  backgroundColor: brand.colors.limeSoft,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: brand.radii.pill,
                  marginTop: 10,
                  marginBottom: 10,
                }}
              >
                <CheckCircle2 size={14} color={brand.colors.limeDark} />
                <Text
                  style={{
                    fontSize: 11,
                    color: brand.colors.limeDark,
                    fontFamily: brand.typography.fontFamily.bold,
                  }}
                >
                  Settled
                </Text>
              </View>

              <AmountText
                paisa={
                  selectedTx.direction === "CREDIT"
                    ? BigInt(selectedTx.amountPaisa)
                    : -BigInt(selectedTx.amountPaisa)
                }
                size="lg"
                tone={selectedTx.direction === "CREDIT" ? "credit" : "debit"}
                showPlus={selectedTx.direction === "CREDIT"}
              />
              <Text
                style={{
                  fontSize: 14,
                  color: brand.colors.textPrimary,
                  fontFamily: brand.typography.fontFamily.semibold,
                  marginTop: 6,
                }}
              >
                {selectedTx.title}
              </Text>
            </View>

            <View
              style={{
                backgroundColor: brand.colors.surface,
                borderRadius: brand.radii.md,
                borderWidth: 1,
                borderColor: brand.colors.border,
                padding: 14,
                gap: 10,
              }}
            >
              {[
                { label: "Reference ID", value: selectedTx.reference },
                { label: "Counterparty", value: selectedTx.counterparty },
                { label: "Type", value: selectedTx.category.replace(/_/g, " ") },
                { label: "Balance After", value: formatPkr(selectedTx.balanceAfterPaisa) },
                ...(selectedTx.note ? [{ label: "Note", value: selectedTx.note }] : []),
              ].map((row) => (
                <View key={row.label} className="flex-row justify-between gap-4">
                  <Text
                    style={{
                      fontSize: 12,
                      color: brand.colors.textMuted,
                      fontFamily: brand.typography.fontFamily.medium,
                    }}
                  >
                    {row.label}
                  </Text>
                  <Text
                    style={{
                      flex: 1,
                      textAlign: "right",
                      fontSize: 12,
                      color: brand.colors.textPrimary,
                      fontFamily: brand.typography.fontFamily.semibold,
                      fontVariant: ["tabular-nums"],
                    }}
                  >
                    {row.value}
                  </Text>
                </View>
              ))}
            </View>

            <Button label="Done" onPress={() => setSelectedTx(null)} fullWidth />
          </View>
        ) : null}
      </BottomSheet>

      {/* Coming Soon Sheet for Stub Actions */}
      <BottomSheet
        visible={Boolean(stubSheet)}
        onClose={() => setStubSheet(null)}
        title={stubSheet?.title ?? ""}
      >
        <Text
          style={{
            fontSize: 14,
            color: brand.colors.textSecondary,
            fontFamily: brand.typography.fontFamily.regular,
            lineHeight: 21,
            marginBottom: 20,
          }}
        >
          {stubSheet?.body}
        </Text>
        <Button label="Got it" onPress={() => setStubSheet(null)} fullWidth />
      </BottomSheet>
    </View>
  );
}
