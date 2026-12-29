export interface BillerCatalogItem {
  code: string;
  name: string;
  category: "ELECTRICITY" | "GAS" | "INTERNET" | "MOBILE" | "EDUCATION";
}

export const PAKISTAN_BILLERS: readonly BillerCatalogItem[] = [
  { code: "IESCO", name: "IESCO Electricity", category: "ELECTRICITY" },
  { code: "LESCO", name: "LESCO Electricity", category: "ELECTRICITY" },
  { code: "KE", name: "K-Electric", category: "ELECTRICITY" },
  { code: "SNGPL", name: "Sui Northern Gas", category: "GAS" },
  { code: "PTCL", name: "PTCL Flash Fiber", category: "INTERNET" },
  { code: "NAYATEL", name: "Nayatel", category: "INTERNET" },
  { code: "JAZZ", name: "Jazz Prepaid", category: "MOBILE" },
  { code: "ZONG", name: "Zong 4G", category: "MOBILE" },
];
