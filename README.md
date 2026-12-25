<div align="center">

# IntelliContracts

**Protect remote software projects from scope creep, unpaid milestones, and premature code handoff**

Self-hosted digital contract platform where freelance developers, agencies, and remote clients lock project scope into staged milestones, retain code ownership until full payment settles, and verify agreements without third-party custodians.

[![License](https://img.shields.io/badge/License-Apache-blue?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-App_Router-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-UI-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-tokens-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![NestJS](https://img.shields.io/badge/NestJS-CQRS-E0234E?style=flat-square&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-relational-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-cache-DC382D?style=flat-square&logo=redis&logoColor=white)](https://redis.io/)
[![Bun](https://img.shields.io/badge/Bun-workspaces-000000?style=flat-square&logo=bun&logoColor=white)](https://bun.sh/)
[![Zod](https://img.shields.io/badge/Zod-schemas-3E67B1?style=flat-square&logo=zod&logoColor=white)](https://zod.dev/)
[![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?style=flat-square&logo=playwright&logoColor=white)](https://playwright.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)](https://docs.docker.com/compose/)

[**Why IntelliContracts**](#why-intellicontracts) · [**Quickstart**](#quickstart) · [**Features**](#features) · [**Components**](#components) · [**Security**](#limitations--security-considerations) · [**Issues**](https://github.com/fr4ncisx/intellicontracts/issues) · [**License**](LICENSE)

</div>

---

## Why IntelliContracts

Remote software projects break down when scope lives in chat threads, code gets transferred before invoices clear, and generic e-signature PDFs know nothing about staged software delivery. Suing a client across borders over an unpaid milestone costs more than the contract itself, so IntelliContracts enforces clear rules at every stage of delivery.

| Common Project Risk | How IntelliContracts Prevents It |
|---|---|
| **Scope creep in chat threads** | Requires extra requests to become signed change orders linked to the original contract. |
| **Handing over code before payment** | Retains code copyright and repository ownership with the developer until 100 percent payment settles. |
| **Ambiguous milestone approvals** | Replaces casual chat replies with formal deliverable sign-offs tied to staging URLs or commits. |
| **Clients accepting expired quotes** | Rejects late counter-signatures automatically as soon as the UTC proposal deadline passes. |
| **Disputes over altered clauses** | Seals every contract in the browser so changing one character invalidates public verification. |
| **Leaking rates during audits** | Confirms signature validity publicly while keeping prices and tax IDs locked behind a PIN. |

---

## Quickstart

Three steps: copy the environment template, install workspace packages, and start the orchestrated stack.

**1. Configure Local Environment**

```bash
# macOS
cp .env.example .env

# Linux
cp .env.example .env

# Windows
powershell -c "Copy-Item .env.example .env"
```

**2. Install Workspace Dependencies**

```bash
bun install
```

**3. Start the Platform**

<details open>
<summary><b>Local Orchestrator</b> — Docker infra with native hot reload</summary>

```bash
bun run dev
```

</details>

<details>
<summary><b>Full Container Stack</b> — Caddy reverse proxy with isolated services</summary>

```bash
bun run docker:up
```

</details>

> **Note:** `bun run dev` checks `.env` and Docker readiness, starts `postgres` and `redis`, generates the Prisma client, waits for API health on port `3001`, and launches the web app on port `3000`.

---

## Table of Contents

- [Why IntelliContracts](#why-intellicontracts)
- [Quickstart](#quickstart)
- [Features](#features)
- [Components](#components)
- [Installation](#installation)
  - [Prerequisites](#prerequisites)
  - [Database Initialization](#database-initialization)
  - [Verification Suites](#verification-suites)
  - [Environment Variables](#environment-variables)
- [Usage](#usage)
  - [End-to-End Project Workflow](#end-to-end-project-workflow)
  - [Capabilities](#capabilities)
- [Troubleshooting](#troubleshooting)
- [Technical Details](#technical-details)
  - [Cryptographic Pipeline](#cryptographic-pipeline)
  - [Service Topology](#service-topology)
- [Limitations & Security Considerations](#limitations--security-considerations)
- [Feedback](#feedback)

---

## Features

|  |  |
|---|---|
| **Milestone-based delivery** | Splits software projects into clear stages with dedicated budgets, deadlines, and client sign-offs. |
| **Code copyright holdback** | Keeps intellectual property and production license rights with the developer until final settlement. |
| **Chained change orders** | Records scope additions, timeline shifts, and fee adjustments without overwriting the base agreement. |
| **Milestone escrow tracking** | Tracks funded deposits, deliverable evidence, and stage-by-stage release approvals. |
| **Private browser signing** | Signs contracts directly in the user's browser without uploading private keys to any server. |
| **PIN-protected verification** | Lets third parties verify authenticity via hash or QR code without exposing confidential fees. |
| **Certified PDF generation** | Produces downloadable audit certificates with signer fingerprints, timestamps, and verification QR codes. |
| **Cross-border localization** | Supports English and Spanish interfaces, international tax IDs, and integer-cent multi-currency math. |

---

## Components

The system consists of three main components:

1. **Web Client** (`intellicontracts-web`) — Next.js App Router workspace for drafting agreements, signing in the browser, and verifying hashes.
2. **Core API** (`intellicontracts-api`) — NestJS backend managing contract lifecycles, milestone states, tenant isolation, PDF sealing with RFC 3161 timestamps, and PIN lockouts.
3. **Shared Schemas** (`packages/schemas`) — Shared Zod validation contracts enforcing identical rules across forms and API endpoints.

---

## Installation

### Prerequisites

- **Bun** runtime with workspace support
- **Docker Engine** with the Docker Compose plugin running locally
- **Git** command-line client

### Database Initialization

Push the Prisma schema and seed baseline development records once `postgres` is running.

```bash
bun run db:push
bun run db:seed
```

### Verification Suites

Run static analysis, unit suites, and browser checks from the monorepo root.

<details open>
<summary><b>Unit, Lint, and Production Build</b></summary>

```bash
bun run lint
bun --cwd intellicontracts-api test
bun --cwd intellicontracts-web test
bun run build
```

</details>

<details>
<summary><b>End-to-End and Security Audits</b></summary>

```bash
bun run audit:secrets
bun --cwd intellicontracts-web test:e2e
bun run test:load
```

</details>

### Environment Variables

> **Warning:** Replace default secrets and database passwords before exposing any deployment outside localhost.

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | `postgresql://...` | PostgreSQL connection string used by Prisma and API services. |
| `PORT` | `3001` | Internal HTTP port bound by the NestJS API. |
| `JWT_SECRET` | placeholder | Signing secret requiring at least 32 random characters. |
| `APP_URL` | `http://localhost:3000` | Public origin allowed by CORS and verification links. |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | Upstream API origin proxied by the Next.js server. |
| `STORAGE_PROVIDER` | `local` | Document storage backend selector supporting `local` or `s3`. |
| `STORAGE_PATH` | `./storage` | Local directory for sealed contract PDFs in development. |
| `TSA_URL` | `https://freetsa.org/tsr` | RFC 3161 timestamp authority endpoint for PDF sealing. |
| `AWS_S3_BUCKET` | `contracts-vault` | Target S3 or MinIO bucket for encrypted contract artifacts. |
| `AWS_S3_ENDPOINT` | `http://localhost:9000` | Custom S3-compatible endpoint for MinIO or Cloudflare R2. |
| `SMTP_HOST` | `localhost` | Outbound SMTP relay host for transactional contract notifications. |

---

## Usage

### End-to-End Project Workflow

1. Open `http://localhost:3000` and click **Create Account** or **Sign In**.
2. Complete onboarding as an independent professional or a registered company.
3. Go to **Settings → Key Management** to generate or import your encrypted signing keystore.
4. Create a contract defining deliverables, milestone amounts, expiration deadline, code holdback terms, and a six-digit PIN.
5. Sign the agreement in your browser and send the review link to your client for counter-signature.
6. Submit staging links or commit hashes as milestones finish so the client records formal acceptance.
7. Issue a linked addendum whenever new requirements appear outside the agreed scope.
8. Go to **Verify**, enter the contract hash to check authenticity, unlock terms with the PIN, or press <kbd>Escape</kbd> to close the modal.

### Capabilities

- **Zero-custody signing keys** — Keeps private ECDSA keys inside browser IndexedDB or password-encrypted local backups.
- **Strict tenant boundaries** — Blocks cross-account access so only contract creators and invited parties view private records.
- **Millisecond expiration checks** — Validates proposal cutoffs against UTC server time before accepting counter-signatures.
- **Single-flight PDF sealing** — Deduplicates concurrent PDF jobs across isolated Chromium contexts and presigned storage links.
- **Server-enforced PIN lockouts** — Limits failed verification PIN attempts with Redis sliding windows and live retry timers.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| **Missing environment file** | Copy `.env.example` to `.env` in the workspace root, then rerun `bun run dev`. |
| **Docker daemon unavailable** | Start Docker Desktop, confirm `docker info` succeeds, and retry `bun run dev`. |
| **Prisma client missing** | Run `bunx prisma generate` inside `intellicontracts-api` or restart `bun run dev`. |
| **PIN verification locked** | Wait for the server countdown timer to finish after five failed PIN attempts. |
| **Port conflict on startup** | Free ports `3000` and `3001`, or stop running containers with `bun run docker:down`. |

---

## Technical Details

### Cryptographic Pipeline

1. The frontend structures localized contract terms, integer-cent amounts, and UTC deadlines into a typed payload.
2. Browser utilities normalize the payload under RFC 8785 JSON Canonicalization Scheme and compute its SHA-256 fingerprint.
3. WebCrypto signs the SHA-256 digest with an ECDSA key pair without exposing the private key.
4. NestJS recomputes the canonical hash, verifies both party signatures against public keys, and enforces expiration cutoffs.
5. The PDF worker embeds verification metadata and a QR code into a sealed PDF served via short-lived presigned URLs.

### Service Topology

| Service | Port | Route | Role |
|---|---|---|---|
| **Caddy Gateway** | `80`, `443` | `/`, `/api/*` | Edge TLS termination, security headers, and reverse proxy. |
| **Web Client** | `3000` | `/` | Next.js standalone SSR interface and proxy handler. |
| **Core API** | `3001` | `/api/*` | NestJS REST endpoints, health checks, and verification engine. |
| **PostgreSQL** | `5432` | internal | Relational contract ledger, audit trail, and milestone state. |
| **Redis** | `6379` | internal | Distributed cache and sliding-window rate limiter. |

---

## Limitations & Security Considerations

> **Warning:** Clearing browser storage deletes unexported IndexedDB signing keys permanently. Export an encrypted keystore backup from **Settings → Key Management** first.

- **Non-custodial key model** — The server never receives private keys and cannot recover lost signing credentials.
- **Public hash metadata** — Verification endpoints expose signature validity and timestamps by design while masking commercial clauses behind the contract PIN.
- **Webhook SSRF protection** — Outbound callbacks reject loopback addresses, RFC 1918 private networks, and cloud metadata endpoints.
- **Container network isolation** — Production Compose binds `postgres` and `redis` to an internal bridge network without public host ports.

---

## Feedback

Report bugs, security findings, or feature requests through [GitHub Issues](https://github.com/fr4ncisx/intellicontracts/issues) or submit improvements via [Pull Requests](https://github.com/fr4ncisx/intellicontracts/pulls).

---

<div align="center">

**Star [IntelliContracts on GitHub](https://github.com/fr4ncisx/intellicontracts) to support safer remote software contracting.**

</div>
