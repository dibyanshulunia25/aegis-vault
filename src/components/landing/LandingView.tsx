"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Flame, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { VaultCanvasFallback } from "@/components/three/VaultCanvas";

const VaultCanvas = dynamic(() => import("@/components/three/VaultCanvas"), {
  ssr: false,
  loading: () => <VaultCanvasFallback />,
});

const easeOutExpo = [0.16, 1, 0.3, 1] as const;

export function LandingView() {
  const shouldReduceMotion = useReducedMotion();

  const fadeProps = (delay = 0) =>
    shouldReduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: "-40px" },
          transition: { duration: 0.45, delay, ease: easeOutExpo },
        };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#09090B]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#FAFAFA]">
              AegisVault
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-[#A1A1AA] md:flex">
            <a href="#architecture" className="transition-colors hover:text-[#FAFAFA]">
              Cryptography
            </a>
            <a href="#isolation" className="transition-colors hover:text-[#FAFAFA]">
              RBAC &amp; Audit
            </a>
            <Link href="/login" className="transition-colors hover:text-[#FAFAFA]">
              Sign in
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-[4px] border border-white/[0.08] px-3.5 py-2 text-xs font-medium text-[#FAFAFA] transition-colors hover:border-white/[0.18] hover:bg-[#111114] md:hidden"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#050507] transition-colors hover:bg-[#059669]"
            >
              Open Vault
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main>
        <section className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-5 pb-20 pt-12 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:pb-28 lg:pt-20">
          <div className="lg:col-span-6">
            <motion.h1
              {...fadeProps(0)}
              className="font-display text-[clamp(2.5rem,4.6vw,4.25rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-[#FAFAFA]"
            >
              Zero-trust secret custody for engineering teams.
            </motion.h1>

            <motion.p
              {...fadeProps(0.08)}
              className="mt-6 max-w-[58ch] text-base leading-relaxed text-[#A1A1AA] sm:text-lg"
            >
              Store production API keys with per-record AES-256-GCM encryption, share credentials
              over burn-after-reading links, and enforce multi-tenant RBAC with an immutable audit
              ledger.
            </motion.p>

            <motion.div
              {...fadeProps(0.14)}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#10B981] px-5 py-3 text-sm font-semibold text-[#050507] transition-colors hover:bg-[#059669]"
              >
                Create Organization Vault
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-[4px] border border-white/[0.12] bg-[#111114] px-5 py-3 text-sm font-medium text-[#FAFAFA] transition-colors hover:border-white/[0.24] hover:bg-[#18181C]"
              >
                Sign in to Workspace
              </Link>
            </motion.div>

            {/* Technical Spec Bar */}
            <motion.dl
              {...fadeProps(0.2)}
              className="mt-10 grid grid-cols-3 divide-x divide-white/[0.08] border border-white/[0.08] bg-[#111114] rounded-[6px]"
            >
              <div className="p-3.5 sm:p-4">
                <dt className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#71717A]">
                  Cipher
                </dt>
                <dd className="mt-1 font-mono-tabular text-xs font-medium text-[#FAFAFA] sm:text-sm">
                  AES-256-GCM
                </dd>
              </div>
              <div className="p-3.5 sm:p-4">
                <dt className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#71717A]">
                  KDF / Auth
                </dt>
                <dd className="mt-1 font-mono-tabular text-xs font-medium text-[#FAFAFA] sm:text-sm">
                  Argon2id
                </dd>
              </div>
              <div className="p-3.5 sm:p-4">
                <dt className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#71717A]">
                  Session
                </dt>
                <dd className="mt-1 font-mono-tabular text-xs font-medium text-emerald-400 sm:text-sm">
                  HttpOnly Strict
                </dd>
              </div>
            </motion.dl>
          </div>

          <div className="flex items-center justify-center lg:col-span-6">
            <VaultCanvas />
          </div>
        </section>

        {/* Asymmetric Bento Grid Storytelling */}
        <section
          id="architecture"
          className="mx-auto max-w-7xl border-t border-white/[0.08] px-5 py-20 sm:px-8"
        >
          <div className="max-w-2xl">
            <h2 className="font-display text-[clamp(1.85rem,3.2vw,2.75rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[#FAFAFA]">
              Cryptographic isolation from database row to browser cookie.
            </h2>
            <p className="mt-3 text-base text-[#A1A1AA]">
              Every secret, ephemeral share, and session token is bounded by deterministic server-side
              invariants.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Cell 1: Wide (7 cols) — AES-256-GCM Anatomy */}
            <motion.article
              {...fadeProps(0)}
              className="flex flex-col justify-between rounded-[6px] border border-white/[0.08] bg-[#111114] p-6 sm:p-8 lg:col-span-7"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
                    <KeyRound className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    Per-Record Authenticated Encryption
                  </span>
                  <span className="rounded-[4px] border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono-tabular text-[11px] text-emerald-400">
                    12B RANDOM IV
                  </span>
                </div>
                <p className="mt-3 max-w-[54ch] text-sm leading-relaxed text-[#A1A1AA]">
                  Rotating or creating a key generates a fresh 12-byte initialization vector and
                  16-byte authentication tag. Tampering with a single bit invalidates decryption.
                </p>
              </div>

              <div className="mt-6 rounded-[4px] border border-white/[0.08] bg-[#050507] p-4 font-mono-tabular text-xs leading-relaxed">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5 text-[#71717A]">
                  <span>STRIPE_LIVE_SECRET · production · v4</span>
                  <span className="text-emerald-400">VERIFIED TAG</span>
                </div>
                <div className="mt-3 space-y-1.5 text-[#A1A1AA]">
                  <p>
                    <span className="text-[#71717A]">iv: </span>
                    <span className="text-[#FAFAFA]">9f4c2a1b8e70d3c114a9e082</span>
                  </p>
                  <p className="truncate">
                    <span className="text-[#71717A]">ciphertext: </span>
                    <span>7d31e8a0c4b29f1167e8a9023f11c48b...</span>
                  </p>
                  <p>
                    <span className="text-[#71717A]">authTag: </span>
                    <span className="text-emerald-400">4a91f0c2e83b719d04c1a8e59b2017d6</span>
                  </p>
                </div>
              </div>
            </motion.article>

            {/* Cell 2: Narrow (5 cols) — Burn-After-Reading */}
            <motion.article
              {...fadeProps(0.06)}
              className="flex flex-col justify-between rounded-[6px] border border-white/[0.08] bg-[#111114] p-6 sm:p-8 lg:col-span-5"
            >
              <div>
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
                  <Flame className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  Atomic Burn-After-Reading Links
                </span>
                <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
                  Only the SHA-256 hash of a share token is persisted. The first consumption
                  executes an optimistic database transaction; every subsequent request returns{" "}
                  <code className="font-mono-tabular text-[#FAFAFA]">410 GONE</code>.
                </p>
              </div>

              <div className="mt-6 space-y-2 font-mono-tabular text-xs">
                <div className="flex items-center justify-between rounded-[4px] border border-white/[0.08] bg-[#050507] px-3.5 py-2.5">
                  <span className="text-[#A1A1AA]">1. POST /api/shares/:token/consume</span>
                  <span className="text-emerald-400">200 OK</span>
                </div>
                <div className="flex items-center justify-between rounded-[4px] border border-white/[0.08] bg-[#050507] px-3.5 py-2.5">
                  <span className="text-[#A1A1AA]">2. POST /api/shares/:token/consume</span>
                  <span className="text-red-400">410 BURNED</span>
                </div>
              </div>
            </motion.article>

            {/* Cell 3: Narrow (5 cols) — Multi-Tenant RBAC */}
            <motion.article
              id="isolation"
              {...fadeProps(0.1)}
              className="flex flex-col justify-between rounded-[6px] border border-white/[0.08] bg-[#111114] p-6 sm:p-8 lg:col-span-5"
            >
              <div>
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  Organization-Scoped RBAC
                </span>
                <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
                  Every repository query requires an explicit{" "}
                  <code className="font-mono-tabular text-[#FAFAFA]">organizationId</code> and role
                  check. Auditors inspect logs without plaintext reveal access.
                </p>
              </div>

              <div className="mt-6 divide-y divide-white/[0.06] rounded-[4px] border border-white/[0.08] bg-[#050507] font-mono-tabular text-xs">
                {[
                  { role: "OWNER", scope: "Org · Members · Secrets · Audit", color: "text-emerald-400" },
                  { role: "ADMIN", scope: "Members · Secrets · Revoke", color: "text-[#FAFAFA]" },
                  { role: "MEMBER", scope: "Create · Reveal · Rotate · Share", color: "text-[#A1A1AA]" },
                  { role: "AUDITOR", scope: "Metadata · Audit Only (No Reveal)", color: "text-amber-400" },
                ].map((row) => (
                  <div key={row.role} className="flex items-center justify-between px-3.5 py-2">
                    <span className={row.color}>{row.role}</span>
                    <span className="text-[#71717A]">{row.scope}</span>
                  </div>
                ))}
              </div>
            </motion.article>

            {/* Cell 4: Wide (7 cols) — Immutable Audit Ledger */}
            <motion.article
              {...fadeProps(0.14)}
              className="flex flex-col justify-between rounded-[6px] border border-white/[0.08] bg-[#111114] p-6 sm:p-8 lg:col-span-7"
            >
              <div>
                <h3 className="text-sm font-semibold text-[#FAFAFA]">
                  Immutable Audit Ledger with Request Correlation
                </h3>
                <p className="mt-3 max-w-[56ch] text-sm leading-relaxed text-[#A1A1AA]">
                  Every login, secret reveal, rotation, revocation, and share consumption is written
                  with actor identity, client IP, and a UUID{" "}
                  <code className="font-mono-tabular text-[#FAFAFA]">requestId</code>.
                </p>
              </div>

              <div className="mt-6 overflow-x-auto rounded-[4px] border border-white/[0.08] bg-[#050507]">
                <table className="w-full text-left font-mono-tabular text-xs">
                  <thead className="border-b border-white/[0.08] text-[#71717A]">
                    <tr>
                      <th className="px-3.5 py-2.5 font-medium">EVENT</th>
                      <th className="px-3.5 py-2.5 font-medium">TARGET</th>
                      <th className="px-3.5 py-2.5 font-medium">REQUEST ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-[#A1A1AA]">
                    <tr>
                      <td className="px-3.5 py-2 text-emerald-400">SECRET_ROTATED</td>
                      <td className="px-3.5 py-2 text-[#FAFAFA]">OPENAI_API_KEY (v3)</td>
                      <td className="px-3.5 py-2">req_8f2a9c10</td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2 text-amber-400">SHARE_CONSUMED</td>
                      <td className="px-3.5 py-2 text-[#FAFAFA]">OneTimeShare (burned)</td>
                      <td className="px-3.5 py-2">req_3b71e402</td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2 text-[#FAFAFA]">SECRET_REVEALED</td>
                      <td className="px-3.5 py-2 text-[#FAFAFA]">POSTGRES_REPLICA_URL</td>
                      <td className="px-3.5 py-2">req_91c4d07e</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </motion.article>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.08] bg-[#09090B]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-5 py-8 text-xs text-[#71717A] sm:flex-row sm:items-center sm:px-8">
          <p className="font-mono-tabular">
            AegisVault · AES-256-GCM · Argon2id · Strict Multi-Tenant Isolation
          </p>
          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-[#FAFAFA]">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-[#FAFAFA]">
              Register
            </Link>
            <a href="/api/health" className="font-mono-tabular hover:text-[#FAFAFA]">
              /api/health
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
