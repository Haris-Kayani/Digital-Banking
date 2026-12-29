import React from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, View } from "react-native";
import { X } from "lucide-react-native";
import { brand } from "@ubank/theme";

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function BottomSheet({ visible, onClose, title, subtitle, children }: BottomSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1, justifyContent: "flex-end" }}
      >
        <Pressable
          onPress={onClose}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: brand.colors.backdrop,
          }}
        />
        <View
          style={{
            backgroundColor: brand.colors.surface,
            borderTopLeftRadius: brand.radii.xl,
            borderTopRightRadius: brand.radii.xl,
            paddingTop: 12,
            paddingHorizontal: 20,
            paddingBottom: 28,
            maxHeight: "88%",
          }}
        >
          <View className="items-center mb-3">
            <View
              style={{
                width: 40,
                height: 4,
                borderRadius: brand.radii.pill,
                backgroundColor: brand.colors.borderStrong,
              }}
            />
          </View>

          <View className="flex-row items-start justify-between mb-4">
            <View className="flex-1 pr-3">
              <Text
                style={{
                  fontSize: 18,
                  color: brand.colors.textPrimary,
                  fontFamily: brand.typography.fontFamily.bold,
                }}
              >
                {title}
              </Text>
              {subtitle ? (
                <Text
                  style={{
                    fontSize: 13,
                    color: brand.colors.textSecondary,
                    fontFamily: brand.typography.fontFamily.regular,
                    marginTop: 2,
                  }}
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <Pressable
              onPress={onClose}
              accessibilityLabel="Close sheet"
              style={{
                width: 34,
                height: 34,
                borderRadius: brand.radii.pill,
                backgroundColor: brand.colors.canvas,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={18} color={brand.colors.textSecondary} />
            </Pressable>
          </View>

          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
