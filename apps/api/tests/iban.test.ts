import { describe, expect, it } from "vitest";
import { ibanMod97, isValidPakistaniIban } from "@ubank/shared";
import { generateAccountNumber, generatePakistaniIban } from "../src/utils/iban";

describe("Pakistani IBAN generation & mod-97 validation", () => {
  it("generates a 24-character PK IBAN with valid ISO 13616 mod-97 check digits", () => {
    const accountNumber = "0101849201744921";
    const iban = generatePakistaniIban(accountNumber, "UMBK");

    expect(iban).toHaveLength(24);
    expect(iban).toMatch(/^PK\d{2}UMBK0101849201744921$/);
    expect(ibanMod97(iban)).toBe(1);
    expect(isValidPakistaniIban(iban)).toBe(true);
  });

  it("generates valid random account numbers and IBANs consistently", () => {
    for (let i = 0; i < 20; i++) {
      const acc = generateAccountNumber("0101");
      expect(acc).toMatch(/^0101\d{12}$/);
      const iban = generatePakistaniIban(acc);
      expect(isValidPakistaniIban(iban)).toBe(true);
    }
  });

  it("rejects tampered IBAN check digits", () => {
    const iban = generatePakistaniIban("0101849201744921", "UMBK");
    const tamperedDigit = iban[2] === "9" ? "0" : String(Number(iban[2]) + 1);
    const tampered = `PK${tamperedDigit}${iban.slice(3)}`;
    expect(isValidPakistaniIban(tampered)).toBe(false);
  });

  it("rejects invalid account length or bank code", () => {
    expect(() => generatePakistaniIban("12345", "UMBK")).toThrow();
    expect(() => generatePakistaniIban("0101849201744921", "UB")).toThrow();
  });
});
