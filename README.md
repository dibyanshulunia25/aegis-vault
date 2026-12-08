# AegisVault

**Enterprise Multi-Tenant API Key & Encrypted Secret-Sharing SaaS**

AegisVault is a cryptographic-first secret vault built for engineering teams. It encrypts every secret at rest using AES-256-GCM (with a unique 12-byte random IV and 16-byte authentication tag per record), isolates tenants with organization-scoped RBAC, provides atomic burn-after-reading one-time secret links, and logs every access and mutation to an immutable audit ledger.

---

## Core Features

- **Per-Record AES-256-GCM Encryption:** Secret values and one-time share payloads are encrypted at rest with Node `crypto` `aes-256-gcm` using a 32-byte `ENCRYPTION_MASTER_KEY`, a fresh 12-byte random IV per write, and an authenticated tag.
- **Zero-Trust Cookie Authentication:** Passwords are hashed with **Argon2id**. Sessions use 15-minute JWT access tokens and 7-day rotating refresh tokens stored exclusively in `HttpOnly; SameSite=Strict` (`Secure` in production) cookies—never `localStorage`. Refresh token reuse automatically revokes the entire `familyId` token family.
- **Multi-Tenant RBAC & IDOR Protection:** Every repository query scopes by `organizationId` and enforces `Membership` roles (`OWNER`, `ADMIN`, `MEMBER`, `AUDITOR`). Auditors can inspect metadata and audit logs without plaintext reveal access.
- **Atomic Burn-After-Reading Links:** One-time shares store only the `SHA-256` hash of the share token. Views are consumed inside an optimistic Prisma transaction (`410 GONE` once burned or expired).
- **Sliding-Window Rate Limiting:** Redis-backed sliding-window rate limiter with automatic in-memory fallback protects auth, secret reveal/rotation, and share consumption endpoints.
- **Dark Studio 3D UI:** Built with Next.js 15 App Router, Tailwind CSS v4, Framer Motion, and an interactive React Three Fiber (`@react-three/fiber`) cryptographic torus-knot hero with `prefers-reduced-motion` support and explicit GPU resource disposal.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, TypeScript strict)
- **Database & ORM:** PostgreSQL 16 + Prisma ORM
- **Cache / Rate Limiting:** Redis 7 (`ioredis`) with in-memory sliding-window fallback
- **Security:** `argon2` (Argon2id), `jose` (HS256 JWT), Node `crypto` (AES-256-GCM, SHA-256), `zod` boundary validation
- **UI & 3D:** Tailwind CSS v4, `@react-three/fiber`, `@react-three/drei`, `three`, `framer-motion`, `lucide-react`
- **Testing:** Vitest integration & cryptography test suite

---

## Architecture

AegisVault enforces a strict unidirectional backend dependency flow:

```text
src/app/api/**/route.ts   (HTTP boundary + 100% Zod validation + rate limits)
        │
        ▼
src/services/*.service.ts (Business logic, RBAC, AES-256-GCM crypto, audit logging)
        │
        ▼
src/repositories/*.repository.ts (Prisma ORM, strict organizationId scoping)
```

- All error responses return a uniform `{ code, message, requestId }` envelope without leaking stack traces or SQL errors.
- Security headers (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and production `Strict-Transport-Security`) and CORS origin allowlists are enforced in `src/middleware.ts`.

---

## Local Setup (Windows 11 / WSL / macOS / Linux)

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Start PostgreSQL & Redis
```bash
docker compose up -d
```
*(Mapped to host ports `5433` for PostgreSQL and `6380` for Redis to avoid colliding with default local services.)*

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Generate three separate 32-byte hex keys:
```bash
node -e "console.log('ENCRYPTION_MASTER_KEY=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('JWT_ACCESS_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('JWT_REFRESH_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Run Database Migrations & Generate Prisma Client
```bash
pnpm db:migrate --name init
pnpm db:generate
```

### 5. Run Verification Suite & Start App
```bash
pnpm typecheck
pnpm test
pnpm dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## API Endpoints

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Service health check |
| `POST` | `/api/auth/register` | Public (rate-limited) | Register user + default `OWNER` organization |
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticate & set `HttpOnly` cookies |
| `POST` | `/api/auth/refresh` | Refresh cookie | Rotate refresh token (`familyId` reuse detection) |
| `POST` | `/api/auth/logout` | Refresh cookie | Revoke token family & clear cookies |
| `GET` | `/api/auth/me` | Authenticated | Current user & organization memberships |
| `GET/POST` | `/api/organizations` | Authenticated | List or create organizations |
| `GET/POST` | `/api/organizations/:orgId/members` | Org Member / Admin+ | List or invite organization members |
| `PATCH/DELETE` | `/api/organizations/:orgId/members/:memberId` | Admin / Owner | Update member role or remove member |
| `GET/POST` | `/api/organizations/:orgId/secrets` | All / Member+ | List masked secrets or store encrypted secret |
| `POST` | `/api/organizations/:orgId/secrets/:secretId/reveal` | Member+ (rate-limited) | Decrypt & return plaintext secret + audit |
| `POST` | `/api/organizations/:orgId/secrets/:secretId/rotate` | Member+ (rate-limited) | Re-encrypt with fresh IV & increment version |
| `DELETE` | `/api/organizations/:orgId/secrets/:secretId` | Admin+ | Revoke secret |
| `GET/POST` | `/api/organizations/:orgId/shares` | All / Member+ | List or create burn-after-reading share link |
| `POST` | `/api/shares/:token/consume` | Public (rate-limited) | Atomically consume & decrypt one-time share |
| `GET` | `/api/organizations/:orgId/audit` | All Org Roles | Paginated immutable audit log |

---

## Scripts

- `pnpm dev` — Start Next.js development server (Turbopack)
- `pnpm build` — Build production bundle
- `pnpm start` — Start production server
- `pnpm typecheck` — Run `tsc --noEmit`
- `pnpm test` — Run Vitest cryptography, rate-limit, and multi-tenant security integration tests
- `pnpm db:validate` / `pnpm db:migrate` / `pnpm db:studio` — Prisma schema & database tools

---

## License

This project is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)** — see the [LICENSE](./LICENSE) file for full details.
