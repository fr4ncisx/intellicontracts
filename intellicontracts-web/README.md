# IntelliContracts Frontend Web UI (`intellicontracts-web`)

Client-side user interface and cryptographic signing portal for IntelliContracts. Engineered for zero-knowledge key isolation, WCAG 2.2 AAA accessibility, and dark palette chromatic harmony.

---

## Architecture & Technology Stack

- **Framework**: Next.js 16 (App Router, Turbopack, React 19)
- **Runtime & Package Manager**: [Bun](https://bun.sh) (v1.2+)
- **Cryptographic Engine**: W3C WebCrypto API (ECDSA Curve P-256 / SHA-256)
- **Styling & Design System**: Tailwind CSS with unified dark palette tokens
- **State Management**: Zustand for UI state and transient signing stores
- **Internationalization**: Native i18n multi-language engine (`en`, `es`)
- **Type Safety**: TypeScript Strict Mode (`strict: true`, zero `any`)

---

## Directory Structure

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx             # User authentication portal
│   │   └── register/page.tsx          # Multi-jurisdiction onboarding form
│   ├── (dashboard)/
│   │   ├── contracts/
│   │   │   ├── new/page.tsx           # Contract authoring studio
│   │   │   ├── [id]/page.tsx          # Contract detail and milestone manager
│   │   │   └── page.tsx               # Active contracts list
│   │   └── settings/keys/page.tsx     # WebCrypto keypair manager and export
│   ├── sign/[id]/page.tsx             # Frictionless recipient signing portal
│   ├── verify/[id]/page.tsx           # Public zero-knowledge verification portal
│   ├── layout.tsx                     # Root layout with providers
│   └── page.tsx                       # Landing presentation page
├── features/
│   ├── auth/                          # Authentication hooks, forms, and DTOs
│   ├── contracts/                     # Contract authoring, milestone management, signing canvas
│   ├── crypto/                        # WebCrypto P-256 engine, RFC 8785 canonicalizer, IndexedDB keystore
│   └── verification/                  # QR code scanner, PIN unmasking, tamper inspector
├── shared/
│   ├── components/                    # Accessible UI primitives (Button, Modal, Card, Badge)
│   └── utils/                         # Date formatting (ms UTC), string utilities
└── styles/
    └── globals.css                    # Tailwind CSS dark theme tokens
```

---

## Zero-Knowledge Client Security

1. **In-Browser Key Generation**:
   Private cryptographic keys are generated directly inside the browser using `window.crypto.subtle.generateKey` with ECDSA P-256.
2. **Zero Private Key Transmission**:
   Private keys are never transmitted over the network or logged on backend servers. They remain stored exclusively in encrypted client IndexedDB or exported as password-protected keystore files (AES-256-GCM).
3. **Canonical Normalization**:
   Payloads are canonicalized client-side via RFC 8785 before signing, ensuring deterministic byte fingerprints regardless of JSON serialization differences.

---

## Local Development Workflow

```bash
# 1. Install workspace dependencies from monorepo root
bun install

# 2. Launch development server with Turbopack (Port 3000)
bun run dev

# 3. Static typechecking and linting
bun run lint

# 4. Production build compilation
bun run build
```
