# IntelliContracts Backend Core API (`intellicontracts-api`)

Enterprise backend engine for cryptographic digital contract lifecycle, RFC 8785 canonicalization, asymmetric signature verification, and certified PDF generation.

---

## Architecture & Technology Stack

- **Runtime & Package Manager**: [Bun](https://bun.sh) (v1.2+)
- **Framework**: NestJS 12 (Express platform, TypeScript Strict Mode)
- **Database & ORM**: PostgreSQL 18 with [Prisma ORM](https://www.prisma.io) (`@prisma/client`, `@prisma/adapter-pg`)
- **Architecture Pattern**: Hexagonal / Clean Domain-Driven Design (DDD) with CQRS
- **Document Engine**: Headless Chromium (Puppeteer), RFC 3161 Timestamping Client, Dynamic QR Watermarking
- **Security & RBAC**: Role-Based Access Control (`UserRole { USER, ADMIN }`), Rate Limiting, Helmet, Anti-SSRF Webhooks

---

## Module Structure

```
src/
├── modules/
│   ├── admin/                 # RBAC Admin endpoints (/api/v1/admin/stats, users, contracts)
│   ├── auth/                  # JWT, Bcrypt, Google OAuth, RateLimiterGuard, CurrentUser
│   ├── contracts/             # CQRS contract creation, sequential signing, BOLA isolation
│   ├── crypto-verification/   # RFC 8785 canonicalizer, ECDSA P-256 verification, public portal
│   ├── pdf-engine/            # Puppeteer PDF compiler, RFC 3161 TSA, local/S3 storage adapters
│   ├── escrow/                # Milestone funding and release state machine
│   ├── notifications/         # Email notifications and signing invitation delivery
│   ├── realtime-events/       # Anti-SSRF webhook engine with HMAC-SHA256 signatures
│   └── health/                # Terminus liveness and readiness probes
└── shared/
    ├── cache/                 # Memory and Redis L2 Cache providers
    ├── memory/                # MemoryGuardService (RSS/Heap telemetry and GC compaction)
    ├── pipes/                 # ZodValidationPipe
    ├── prisma/                # PrismaService singleton
    └── security/              # RateLimiterGuard, RolesGuard, @Roles decorator
```

---

## Environment Configuration

Configure `.env` in `intellicontracts-api/`:

```bash
# Relational Database
DATABASE_URL="postgresql://postgres:admin@localhost:5432/intellicontracts_db?schema=public"

# Security Secrets (min 32 chars)
JWT_SECRET="dev-testing-jwt-secret-do-not-use-in-production-32-chars"

# Storage Configuration
STORAGE_PROVIDER="local"
STORAGE_LOCAL_PATH="./storage"

# Network & Server Port
PORT=3001
CORS_ORIGIN="http://localhost:3000"
```

---

## Local Development Workflow

Run services directly via Bun without Docker:

```bash
# 1. Install workspace dependencies
bun install

# 2. Push Prisma schema to PostgreSQL and generate client
bunx prisma db push
bunx prisma generate

# 3. Seed database with Admin and Demo accounts
bun prisma/seed.ts

# 4. Launch API server in watch mode (Port 3001)
bun run start:dev
```

---

## Quality Gates & Verification

```bash
# Run all unit and integration tests (126 tests)
bun test

# Static typechecking and ESLint analysis
bun run lint

# Production build compilation
bun run build
```
