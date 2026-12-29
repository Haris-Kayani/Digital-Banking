import React from "react";
import { Redirect, Tabs } from "expo-router";
import { ArrowLeftRight, CreditCard, Home, LayoutGrid, PiggyBank } from "lucide-react-native";
import { brand } from "@ubank/theme";
import { useAuth } from "../../src/features/auth/auth.context";

export default function TabsLayout() {
  const { isAuthenticated, isLoading } = useAuth();

  if (!isLoading && !isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: brand.colors.navy,
        tabBarInactiveTintColor: brand.colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: brand.typography.fontFamily.semibold,
          marginBottom: 4,
        },
        tabBarStyle: {
          backgroundColor: brand.colors.surface,
          borderTopColor: brand.colors.border,
          borderTopWidth: 1,
          height: 68,
          paddingTop: 6,
          paddingBottom: 8,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => <Home size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="payments"
        options={{
          title: "Payments",
          tabBarIcon: ({ color, size }) => <ArrowLeftRight size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="cards"
        options={{
          title: "Cards",
          tabBarIcon: ({ color, size }) => <CreditCard size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="pots"
        options={{
          title: "Pots",
          tabBarIcon: ({ color, size }) => <PiggyBank size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "More",
          tabBarIcon: ({ color, size }) => <LayoutGrid size={size - 2} color={color} />,
        }}
      />
    </Tabs>
  );
}
