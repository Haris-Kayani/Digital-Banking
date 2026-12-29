# UBank Digital

A TypeScript monorepo for a Pakistani digital banking application built with **Expo (React Native + Expo Router + NativeWind)**, **Fastify + PostgreSQL (Drizzle ORM)**, and shared **Zod** validation and brand design tokens.

## Architecture Overview

```text
ubank-digital/
├── apps/
│   ├── api/                 # Fastify REST API + PostgreSQL double-entry ledger
│   │   └── src/
│   │       ├── config/      # Zod-validated environment configuration
│   │       ├── db/          # Drizzle schema, SQL migrations, and dev seed
│   │       ├── modules/     # auth, accounts, ledger, transfers, pots, bills
│   │       ├── plugins/     # JWT auth, rate limiting, idempotency, audit logs, error handling
│   │       └── utils/       # ISO 13616 Pakistani IBAN generator, bcrypt/crypto, error classes
│   └── mobile/              # Expo Router + NativeWind mobile app (iOS, Android, Web)
│       ├── app/             # (auth)/login, signup, forgot-mpin; (tabs)/home, payments, cards, pots, more
│       └── src/
│           ├── components/  # Reusable UI components (Wordmark, BalanceCard, QuickActions, PotCard, MpinPad, etc.)
│           ├── features/    # Feature-scoped API clients, context, and hooks
│           └── lib/         # Fetch client with token refresh, secure storage, formatters
├── packages/
│   ├── shared/              # Shared Zod schemas, PK mobile/CNIC/IBAN validators, paisa money helpers
│   └── theme/               # Centralised brand tokens (brand.ts) consumed by NativeWind & components
└── docker-compose.yml       # Local PostgreSQL 17 container
```

### Key Design Decisions
- **Double-entry ledger (`bigint` paisa):** Every monetary amount is stored as integer paisa (`1 PKR = 100 paisa`). All balance movements post balanced `journal_entries` and `ledger_lines` where `SUM(amount_paisa) = 0`, using PostgreSQL transactions and deterministic row-level locking (`SELECT ... FOR UPDATE`).
- **Idempotency & Auditability:** State-changing money transfers accept an `Idempotency-Key` header persisted in `idempotency_keys` so retries return the original result without double-debiting. Sensitive actions write to `audit_logs`.
- **Single-source-of-truth branding:** All colors, typography, radii, and bank identity strings (`appName`, `wordmark`, `bankCode`) live in `packages/theme/src/brand.ts`.
- **Pakistani banking standards:** Validates `+92 3XX-XXXXXXX` mobile numbers (used as Raast IDs), `XXXXX-XXXXXXX-X` NADRA CNICs, and generates 24-character Pakistani IBANs (`PK` + ISO 13616 mod-97 check digits + `UMBK` + 16-digit account number).

---

## Prerequisites
- **Node.js** 20+ (tested on Node 24)
- **pnpm** 10+ (`corepack enable`)
- **Docker** (for local PostgreSQL) or a local PostgreSQL 17 instance
- **Expo Go** on your iOS/Android phone (optional, for testing on a physical device)

---

## Local Setup & Running

### 1. Install dependencies
```bash
pnpm install
```

### 2. Start PostgreSQL
```bash
docker compose up -d
```

### 3. Configure environment files
```bash
cp apps/api/.env.example apps/api/.env
cp apps/mobile/.env.example apps/mobile/.env
```

### 4. Run database migrations & seed demo data
```bash
pnpm db:migrate
pnpm db:seed
```

**Seeded Demo Account:**
- **Mobile:** `+92 300-1234567` (`+923001234567`)
- **MPIN:** `1234`
- **Development Sign-Up OTP:** `123456` (controlled by `DEV_FIXED_OTP` in `apps/api/.env`; SMS sending is disabled in development and the OTP is logged by the API).

### 5. Start the API server
```bash
pnpm dev:api
```
The API listens on `http://0.0.0.0:4000` (health check: `GET http://localhost:4000/health`).

### 6. Start the Expo mobile app
```bash
pnpm dev:mobile
```

#### Running on a physical phone with Expo Go (LAN)
Because `localhost` on your phone refers to the phone itself, point `EXPO_PUBLIC_API_URL` in `apps/mobile/.env` to your computer's local Wi-Fi IP address before starting Expo:
```env
EXPO_PUBLIC_API_URL=http://<YOUR_COMPUTER_LAN_IP>:4000
```
Make sure your phone and computer are on the same Wi-Fi network and port `4000` is allowed through your local firewall, then scan the QR code in Expo Go.

---

## Root Scripts
| Command | Description |
| --- | --- |
| `pnpm dev:api` | Start Fastify API in watch mode |
| `pnpm dev:mobile` | Start Expo dev server |
| `pnpm db:migrate` | Apply SQL migrations to PostgreSQL |
| `pnpm db:seed` | Seed demo customer, pots, and sample Pakistani ledger transactions |
| `pnpm test` | Run Vitest unit & PostgreSQL ledger integration tests |
| `pnpm typecheck` | Type-check all workspaces |
| `pnpm lint` | Run ESLint across the monorepo |
| `pnpm format` | Format files with Prettier |
