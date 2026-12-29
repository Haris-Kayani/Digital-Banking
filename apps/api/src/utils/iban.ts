import crypto from "node:crypto";
import { brand } from "@ubank/theme";
import { ibanMod97 } from "@ubank/shared";

/**
 * Generates a 16-digit account number (4-digit branch code + 12-digit unique customer sequence).
 */
export function generateAccountNumber(branchCode = "0101"): string {
  const randomDigits = Array.from(crypto.randomBytes(12))
    .map((b) => String(b % 10))
    .join("");
  return `${branchCode}${randomDigits}`;
}

/**
 * Computes a valid ISO 13616 Pakistani IBAN:
 *   PK + <2 mod-97 check digits> + <4-letter bank code> + <16-digit account number>
 * Total length: 24 characters.
 */
export function generatePakistaniIban(
  accountNumber: string,
  bankCode: string = brand.identity.bankCode,
): string {
  const cleanAccount = accountNumber.replace(/[^\d]/g, "");
  if (cleanAccount.length !== 16) {
    throw new Error("Pakistani IBAN requires a 16-digit account number");
  }
  const cleanBank = bankCode.toUpperCase();
  if (!/^[A-Z]{4}$/.test(cleanBank)) {
    throw new Error("Bank code must be 4 uppercase letters");
  }

  const placeholder = `PK00${cleanBank}${cleanAccount}`;
  const remainder = ibanMod97(placeholder);
  const checkDigits = String(98 - remainder).padStart(2, "0");
  return `PK${checkDigits}${cleanBank}${cleanAccount}`;
}
