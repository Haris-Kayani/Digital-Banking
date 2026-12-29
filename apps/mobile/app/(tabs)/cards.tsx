import React from "react";
import { CreditCard } from "lucide-react-native";
import { brand } from "@ubank/theme";
import { PlaceholderScreen } from "../../src/components/PlaceholderScreen";

export default function CardsTab() {
  return (
    <PlaceholderScreen
      title="My Cards"
      subtitle="Virtual Visa debit card, instant freeze toggle, online spend limits, and PIN controls will live here."
      icon={<CreditCard size={30} color={brand.colors.navy} />}
    />
  );
}
