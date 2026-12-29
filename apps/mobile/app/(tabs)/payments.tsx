import React from "react";
import { ArrowLeftRight } from "lucide-react-native";
import { brand } from "@ubank/theme";
import { PlaceholderScreen } from "../../src/components/PlaceholderScreen";

export default function PaymentsTab() {
  return (
    <PlaceholderScreen
      title="Payments"
      subtitle="Raast transfers, IBFT, utility bills (IESCO, SNGPL, PTCL), and mobile top-ups will live here."
      icon={<ArrowLeftRight size={30} color={brand.colors.navy} />}
    />
  );
}
