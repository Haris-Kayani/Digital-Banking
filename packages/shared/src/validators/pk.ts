import { z } from "zod";

/**
 * Normalizes a Pakistani mobile number into E.164 format (+923XXXXXXXXX).
 * Accepts formats such as:
 * - +923001234567
 * - +92 300-1234567
 * - 03001234567
 * - 0300-1234567
 * - 923001234567
 */
export function normalizePakistaniMobile(input: string): string {
  const digits = input.replace(/[^\d]/g, "");
  if (digits.startsWith("92") && digits.length === 12 && digits[2] === "3") {
    return `+${digits}`;
  }
  if (digits.startsWith("03") && digits.length === 11) {
    return `+92${digits.slice(1)}`;
  }
  if (digits.startsWith("3") && digits.length === 10) {
    return `+92${digits}`;
  }
  return input.trim();
}

export const PK_MOBILE_E164_REGEX = /^\+923\d{9}$/;

export function isValidPakistaniMobile(input: string): boolean {
  return PK_MOBILE_E164_REGEX.test(normalizePakistaniMobile(input));
}

export function formatPakistaniMobileDisplay(input: string): string {
  const normalized = normalizePakistaniMobile(input);
  if (!PK_MOBILE_E164_REGEX.test(normalized)) {
    return input;
  }
  const subscriber = normalized.slice(3); // 3XXXXXXXXX
  return `+92 ${subscriber.slice(0, 3)}-${subscriber.slice(3)}`;
}

/**
 * Normalizes a Pakistani CNIC to XXXXX-XXXXXXX-X.
 */
export function formatCnic(input: string): string {
  const digits = input.replace(/[^\d]/g, "").slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export const PK_CNIC_REGEX = /^\d{5}-\d{7}-\d$/;

export function isValidCnic(input: string): boolean {
  const formatted = formatCnic(input);
  return PK_CNIC_REGEX.test(formatted);
}

/**
 * Computes ISO 13616 / ISO 7064 mod-97-10 remainder for an IBAN string.
 */
export function ibanMod97(iban: string): number {
  const cleaned = iban.replace(/\s+/g, "").toUpperCase();
  const rearranged = cleaned.slice(4) + cleaned.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const expanded = ch >= "A" && ch <= "Z" ? String(ch.charCodeAt(0) - 55) : ch;
    for (const digit of expanded) {
      remainder = (remainder * 10 + Number(digit)) % 97;
    }
  }
  return remainder;
}

/**
 * Validates a 24-character Pakistani IBAN (PK + 2 check digits + 4 bank letters + 16 account digits).
 */
export function isValidPakistaniIban(iban: string): boolean {
  const cleaned = iban.replace(/\s+/g, "").toUpperCase();
  if (!/^PK\d{2}[A-Z]{4}\d{16}$/.test(cleaned)) {
    return false;
  }
  return ibanMod97(cleaned) === 1;
}

export const pkMobileSchema = z
  .string()
  .trim()
  .transform(normalizePakistaniMobile)
  .refine((val) => PK_MOBILE_E164_REGEX.test(val), {
    message: "Enter a valid Pakistani mobile number (+92 3XX-XXXXXXX)",
  });

export const pkCnicSchema = z
  .string()
  .trim()
  .transform(formatCnic)
  .refine((val) => PK_CNIC_REGEX.test(val), {
    message: "Enter a valid 13-digit CNIC (XXXXX-XXXXXXX-X)",
  });

export const cnicIssueDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
  .refine((val) => {
    const parsed = new Date(`${val}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) return false;
    const now = new Date();
    const minDate = new Date("1980-01-01T00:00:00Z");
    return parsed >= minDate && parsed <= now;
  }, "Enter a valid CNIC issue date");

export const mpinSchema = z
  .string()
  .regex(/^\d{4}$/, "MPIN must be exactly 4 digits");

export const otpCodeSchema = z
  .string()
  .regex(/^\d{6}$/, "OTP must be 6 digits");
