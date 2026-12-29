import { z } from "zod";

export const createPotSchema = z.object({
  name: z.string().trim().min(2, "Pot name must be at least 2 characters").max(40),
  targetAmountPaisa: z
    .union([z.number().int().positive(), z.string().regex(/^\d+$/)])
    .transform((v) => BigInt(v))
    .refine((v) => v >= 100_00n && v <= 100_000_000_00n, {
      message: "Target must be between PKR 100 and PKR 100,000,000",
    }),
  icon: z.enum(["shield", "plane", "home", "car", "graduation", "sparkles"]).default("shield"),
});

export const topUpPotSchema = z.object({
  amountPaisa: z
    .union([z.number().int().positive(), z.string().regex(/^\d+$/)])
    .transform((v) => BigInt(v))
    .refine((v) => v >= 10_00n && v <= 10_000_000_00n, {
      message: "Top-up must be between PKR 10 and PKR 10,000,000",
    }),
  note: z.string().trim().max(120).optional(),
});

export type CreatePotInput = z.input<typeof createPotSchema>;
export type TopUpPotInput = z.input<typeof topUpPotSchema>;

export interface SavingsPotItem {
  id: string;
  accountId: string;
  name: string;
  icon: "shield" | "plane" | "home" | "car" | "graduation" | "sparkles";
  balancePaisa: string;
  targetAmountPaisa: string;
  progressPercent: number;
  createdAt: string;
}
