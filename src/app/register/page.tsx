"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api-client";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<{ message: string; requestId?: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, organizationName, password }),
      });
      router.push("/vault");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError({ message: err.message, requestId: err.requestId });
      } else {
        setError({ message: "Unable to create vault. Please try again." });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090B] px-5 py-12 text-[#FAFAFA]">
      <div className="w-full max-w-md rounded-[6px] border border-white/[0.08] bg-[#111114] p-7 sm:p-9">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#FAFAFA]">
          <span className="flex h-6 w-6 items-center justify-center rounded-[4px] border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
            <Lock className="h-3 w-3" aria-hidden="true" />
          </span>
          <span className="font-display font-bold text-[#FAFAFA]">AegisVault</span>
        </Link>

        <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-[#FAFAFA]">
          Create your organization vault
        </h1>
        <p className="mt-1.5 text-sm text-[#A1A1AA]">
          Passwords are hashed with Argon2id; you start as organization{" "}
          <code className="font-mono-tabular text-emerald-400">OWNER</code>.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-[4px] border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-300"
          >
            <p className="font-medium">{error.message}</p>
            {error.requestId && (
              <p className="mt-1 font-mono-tabular text-[11px] text-red-400/80">
                requestId: {error.requestId}
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="name" className="block text-xs font-medium text-[#A1A1AA]">
              Full name
            </label>
            <input
              id="name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Mercer"
              className="mt-1.5 w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="orgName" className="block text-xs font-medium text-[#A1A1AA]">
              Organization name
            </label>
            <input
              id="orgName"
              type="text"
              required
              minLength={2}
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              placeholder="Acme Infrastructure"
              className="mt-1.5 w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-xs font-medium text-[#A1A1AA]">
              Work email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@acme.dev"
              className="mt-1.5 w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-medium text-[#A1A1AA]">
              Master password (min 12 characters)
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="mt-1.5 w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-[#10B981] px-4 py-2.5 text-sm font-semibold text-[#050507] transition-colors hover:bg-[#059669] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Provisioning Vault..." : "Create Vault"}
            {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>
        </form>

        <p className="mt-6 border-t border-white/[0.08] pt-5 text-center text-xs text-[#A1A1AA]">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-emerald-400 hover:text-emerald-300">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
