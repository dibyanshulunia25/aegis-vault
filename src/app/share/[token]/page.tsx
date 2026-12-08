"use client";

import { use, useState } from "react";
import Link from "next/link";
import { Check, Copy, Flame, Lock, ShieldAlert } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api-client";

interface ConsumedShare {
  id: string;
  label: string | null;
  value: string;
  remainingViews: number;
}

export default function ConsumeSharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const [loading, setLoading] = useState(false);
  const [consumed, setConsumed] = useState<ConsumedShare | null>(null);
  const [error, setError] = useState<{ code: string; message: string; requestId?: string } | null>(
    null,
  );
  const [copied, setCopied] = useState(false);

  async function handleReveal() {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<ConsumedShare>(`/api/shares/${encodeURIComponent(token)}/consume`, {
        method: "POST",
      });
      setConsumed(res);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError({ code: err.code, message: err.message, requestId: err.requestId });
      } else {
        setError({ code: "ERROR", message: "Failed to retrieve secret." });
      }
    } finally {
      setLoading(false);
    }
  }

  async function copySecret() {
    if (!consumed) return;
    await navigator.clipboard.writeText(consumed.value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090B] px-5 py-12 text-[#FAFAFA]">
      <div className="w-full max-w-lg rounded-[6px] border border-white/[0.08] bg-[#111114] p-7 sm:p-9">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#FAFAFA]">
          <span className="flex h-6 w-6 items-center justify-center rounded-[4px] border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
            <Lock className="h-3 w-3" aria-hidden="true" />
          </span>
          <span className="font-display font-bold text-[#FAFAFA]">AegisVault</span>
        </Link>

        {!consumed && !error && (
          <div className="mt-6">
            <div className="inline-flex items-center gap-2 rounded-[4px] border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono-tabular text-[11px] text-amber-300">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              EPHEMERAL PAYLOAD
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#FAFAFA]">
              Reveal one-time secret
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
              Decrypting this link consumes a view atomically. Once the view limit is reached, the
              ciphertext is permanently burned and cannot be recovered.
            </p>
            <button
              type="button"
              onClick={handleReveal}
              disabled={loading}
              className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-[#10B981] px-4 py-3 text-sm font-semibold text-[#050507] transition-colors hover:bg-[#059669] disabled:opacity-60"
            >
              <Flame className="h-4 w-4" aria-hidden="true" />
              {loading ? "Decrypting..." : "Reveal & Burn Secret"}
            </button>
          </div>
        )}

        {consumed && (
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-xl font-bold text-[#FAFAFA]">
                {consumed.label || "Decrypted Secret"}
              </h1>
              <span className="rounded-[4px] border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono-tabular text-[11px] text-emerald-400">
                {consumed.remainingViews === 0
                  ? "BURNED"
                  : `${consumed.remainingViews} VIEW(S) LEFT`}
              </span>
            </div>

            <div className="mt-4 rounded-[4px] border border-white/[0.12] bg-[#050507] p-4">
              <pre className="overflow-x-auto whitespace-pre-wrap break-all font-mono-tabular text-xs leading-relaxed text-[#FAFAFA]">
                {consumed.value}
              </pre>
            </div>

            <button
              type="button"
              onClick={copySecret}
              className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-white/[0.14] bg-[#18181C] px-4 py-2.5 text-sm font-medium text-[#FAFAFA] transition-colors hover:border-white/[0.25]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  Copied to clipboard
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copy secret value
                </>
              )}
            </button>
          </div>
        )}

        {error && (
          <div className="mt-6">
            <div className="inline-flex items-center gap-2 rounded-[4px] border border-red-500/30 bg-red-500/10 px-2.5 py-1 font-mono-tabular text-[11px] text-red-300">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              {error.code}
            </div>
            <h1 className="mt-4 font-display text-xl font-bold text-[#FAFAFA]">
              Secret unavailable
            </h1>
            <p className="mt-2 text-sm text-[#A1A1AA]">{error.message}</p>
            {error.requestId && (
              <p className="mt-3 font-mono-tabular text-xs text-[#71717A]">
                requestId: {error.requestId}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
