import React from "react";
import { PiggyBank } from "lucide-react-native";
import { brand } from "@ubank/theme";
import { PlaceholderScreen } from "../../src/components/PlaceholderScreen";

export default function PotsTab() {
  return (
    <PlaceholderScreen
      title="Savings Pots"
      subtitle="Manage automated round-ups, recurring pot rules, and goal analytics here. You can already create and top up pots from Home."
      icon={<PiggyBank size={30} color={brand.colors.navy} />}
    />
  );
}
