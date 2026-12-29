import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().default("0.0.0.0"),
  DATABASE_URL: z
    .string()
    .url()
    .default("postgresql://ubank:ubank_dev_password@localhost:5432/ubank_digital"),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default("dev-ubank-access-secret-key-change-in-production"),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default("dev-ubank-refresh-secret-key-change-in-production"),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().positive().default(60 * 60 * 24 * 30),
  DEV_FIXED_OTP: z
    .string()
    .regex(/^\d{6}$/)
    .default("123456"),
  CORS_ORIGIN: z.string().default("*"),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(): Env {
  return envSchema.parse(process.env);
}

export const env = loadEnv();
