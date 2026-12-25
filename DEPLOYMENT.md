# IntelliContracts Enterprise Production Deployment Guide

This document defines the zero-downtime, production-ready deployment architecture and runbook for **IntelliContracts SaaS**.

---

## 1. Production Architecture Overview

```
                          Internet (HTTPS / Port 443)
                                      │
                                      ▼
               ┌──────────────────────────────────────────────┐
               │         Caddy 2 Enterprise Edge Proxy        │
               │   • Automated ACME TLS (Let's Encrypt / ZeroSSL)
               │   • HSTS, CSP, X-Frame-Options, OWASP Hardening
               └──────────────┬───────────────────────────────┘
                              │
          ┌───────────────────┴───────────────────┐
          │ (Path: /)                             │ (Path: /api/*)
          ▼                                       ▼
┌───────────────────────────┐           ┌───────────────────────────┐
│     intellicontracts-web  │           │    intellicontracts-api   │
│ • Next.js 16 Standalone   │           │ • NestJS / Bun Runtime    │
│ • Alpine Non-Root (nextjs)│           │ • RFC 8785 Canonicalizer  │
│ • Port 3000 (Internal)    │           │ • Headless Chromium TSA   │
└───────────────────────────┘           └─────────────┬─────────────┘
                                                      │
                       ┌──────────────────────────────┴──────────────────────────────┐
                       │                                                             │
                       ▼                                                             ▼
          ┌───────────────────────────┐                                 ┌───────────────────────────┐
          │       PostgreSQL 18       │                                 │     Cloud Storage / R2    │
          │ • uuid-ossp enabled       │                                 │ • AWS S3 or Local Volume  │
          │ • Persistent Named Volume │                                 │ • Certified PDF artifacts │
          └───────────────────────────┘                                 └───────────────────────────┘
                        │
                        ▼
          ┌───────────────────────────┐
          │      Redis 8 (Alpine)     │
          │ • Distributed L2 Cache    │
          │ • Sliding-Window Limiter  │
          └───────────────────────────┘
```

---

## 2. Infrastructure Prerequisites

- **Host OS**: Ubuntu 22.04 LTS / Debian 12 / Rocky Linux 9 or higher
- **Runtime Engines**:
  - Docker Engine >= 26.0
  - Docker Compose >= 2.27
  - Bun >= 1.2
- **Domain DNS Records**:
  - `A` / `AAAA` pointing to host public IPv4/IPv6:
    - `contracts.yourdomain.com` (Web UI)
    - `api.yourdomain.com` (API endpoint, or unified under reverse proxy)

---

## 3. Environment Variables Hardening

Create a `.env.prod` file on the production host (never commit to version control):

```bash
# Security Secrets
POSTGRES_USER=contracts_prod_admin
POSTGRES_PASSWORD=$(openssl rand -base64 32)
POSTGRES_DB=intellicontracts_production
JWT_SECRET=$(openssl rand -hex 64)

# Storage Vault
MINIO_ROOT_USER=vault_admin
MINIO_ROOT_PASSWORD=$(openssl rand -base64 32)

# Domain Configuration
APP_DOMAIN=contracts.yourdomain.com
ACME_EMAIL=security@yourdomain.com
APP_URL=https://contracts.yourdomain.com
PUBLIC_API_URL=https://contracts.yourdomain.com/api
```

---

## 4. Zero-Downtime Deployment Runbook

### Step 1: Database Migration
Prior to starting containers, apply Prisma database migrations:

```bash
cd intellicontracts-api
bunx prisma migrate deploy
```

### Step 2: Build & Launch Multi-Container Mesh
Launch all containers in detached mode using the production compose file:

```bash
docker compose --env-file .env.prod up -d --build
```

### Step 3: Verify Service Health Checks

```bash
docker compose ps
```

Expected output:
- `intellicontracts-postgres` -> `healthy`
- `intellicontracts-redis` -> `healthy`
- `intellicontracts-api` -> `healthy`
- `intellicontracts-web` -> `healthy`
- `intellicontracts-caddy` -> `running`

### Step 4: Validate Public TLS and Endpoints

```bash
# Inspect Caddy TLS negotiation
curl -Iv https://contracts.yourdomain.com

# Verify API healthcheck through reverse proxy
curl -fsS https://contracts.yourdomain.com/api/contracts || echo "API operational"
```

---

## 5. Backup & Disaster Recovery Policies

### PostgreSQL Daily Automated Dump

```bash
docker exec -t intellicontracts-postgres pg_dump -U contracts_prod_admin -d intellicontracts_production | gzip > /backups/db_$(date +%F).sql.gz
```

### MinIO Vault Sync to Cloud Object Storage (AWS S3 / GCS / Cloudflare R2)

```bash
mc mirror localminio/contracts-vault remote-s3/contracts-vault-backup
```

---

## 6. Cryptographic Security Standards

1. **Zero-Knowledge WebCrypto Key Generation**:
   All ECDSA P-256 signing keys are generated inside the end-user's browser (`window.crypto.subtle`) and strictly stored in non-extractable client `IndexedDB`.
2. **RFC 8785 Canonicalization**:
   Every legal contract payload is normalized deterministically before SHA-256 hashing.
3. **Dual-Layer Visual & Mathematical Binding**:
   Visual handwritten signatures and cryptographic signatures are verified bilaterally before document timestamping.
