import { describe, expect, it } from "vitest";
import {
  formatCnic,
  formatPakistaniMobileDisplay,
  formatPkrParts,
  isValidCnic,
  isValidPakistaniMobile,
  normalizePakistaniMobile,
  pkCnicSchema,
  pkMobileSchema,
} from "@ubank/shared";

describe("Pakistani identity & money validators", () => {
  it("normalizes Pakistani mobile formats to E.164 (+923XXXXXXXXX)", () => {
    expect(normalizePakistaniMobile("03001234567")).toBe("+923001234567");
    expect(normalizePakistaniMobile("+92 300-1234567")).toBe("+923001234567");
    expect(normalizePakistaniMobile("923215550192")).toBe("+923215550192");
    expect(normalizePakistaniMobile("3339876543")).toBe("+923339876543");
    expect(formatPakistaniMobileDisplay("+923001234567")).toBe("+92 300-1234567");
  });

  it("rejects non-Pakistani or invalid mobile numbers", () => {
    expect(isValidPakistaniMobile("+14155551234")).toBe(false);
    expect(isValidPakistaniMobile("02112345678")).toBe(false);
    expect(pkMobileSchema.safeParse("0300123").success).toBe(false);
  });

  it("formats and validates 13-digit CNIC numbers", () => {
    expect(formatCnic("6110148291037")).toBe("61101-4829103-7");
    expect(isValidCnic("61101-4829103-7")).toBe(true);
    expect(pkCnicSchema.parse("6110148291037")).toBe("61101-4829103-7");
    expect(pkCnicSchema.safeParse("61101-12345-7").success).toBe(false);
  });

  it("formats paisa into tabular PKR parts", () => {
    expect(formatPkrParts(24850000n)).toEqual({
      sign: "",
      currency: "PKR",
      whole: "248,500",
      decimals: ".00",
    });
    expect(formatPkrParts(-1482050n)).toEqual({
      sign: "-",
      currency: "PKR",
      whole: "14,820",
      decimals: ".50",
    });
    expect(formatPkrParts(500000n, { showPlus: true })).toEqual({
      sign: "+",
      currency: "PKR",
      whole: "5,000",
      decimals: ".00",
    });
  });
});
