"use client";

import { useState } from "react";
import { Check, Copy, Flame } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api-client";
import type { OrgRole, SecretItem, ShareItem } from "./types";

interface SharesPanelProps {
  orgId: string;
  role: OrgRole;
  shares: ShareItem[];
  preselectedSecret: SecretItem | null;
  onClearPreselected: () => void;
  onRefresh: () => Promise<void>;
}

export function SharesPanel({
  orgId,
  role,
  shares,
  preselectedSecret,
  onClearPreselected,
  onRefresh,
}: SharesPanelProps) {
  const [label, setLabel] = useState(preselectedSecret ? `${preselectedSecret.name} share` : "");
  const [value, setValue] = useState("");
  const [ttlMinutes, setTtlMinutes] = useState(60);
  const [maxViews, setMaxViews] = useState(1);
  const [createdUrl, setCreatedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canWrite = role === "OWNER" || role === "ADMIN" || role === "MEMBER";

  async function handleCreateShare(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const payload = preselectedSecret
        ? {
            label: label || `${preselectedSecret.name} (${preselectedSecret.environment})`,
            secretId: preselectedSecret.id,
            ttlMinutes,
            maxViews,
          }
        : {
            label: label || "Ephemeral Secret",
            value,
            ttlMinutes,
            maxViews,
          };

      const res = await apiFetch<{ shareToken: string }>(
        `/api/organizations/${orgId}/shares`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      );

      const url = `${window.location.origin}/share/${res.shareToken}`;
      setCreatedUrl(url);
      setLabel("");
      setValue("");
      onClearPreselected();
      await onRefresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to create share link.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyUrl() {
    if (!createdUrl) return;
    await navigator.clipboard.writeText(createdUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-[#FAFAFA]">One-Time Shares</h2>
        <p className="mt-1 text-xs text-[#A1A1AA]">
          Generate burn-after-reading links backed by SHA-256 token hashes and strict TTLs.
        </p>
      </div>

      {createdUrl && (
        <div className="rounded-[6px] border border-emerald-500/40 bg-emerald-500/10 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-tabular text-xs font-semibold text-emerald-300">
              ONE-TIME LINK READY (SHOWN ONCE)
            </span>
            <button
              type="button"
              onClick={copyUrl}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-[#050507] hover:bg-[#059669]"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy URL"}
            </button>
          </div>
          <p className="mt-2 break-all font-mono-tabular text-xs text-[#FAFAFA]">{createdUrl}</p>
        </div>
      )}

      {canWrite && (
        <form
          onSubmit={handleCreateShare}
          className="rounded-[6px] border border-white/[0.08] bg-[#111114] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#FAFAFA]">
              {preselectedSecret
                ? `Share Vault Secret: ${preselectedSecret.name}`
                : "Create Ephemeral Share Link"}
            </h3>
            {preselectedSecret && (
              <button
                type="button"
                onClick={onClearPreselected}
                className="cursor-pointer text-xs text-[#71717A] hover:text-[#FAFAFA]"
              >
                Switch to custom payload
              </button>
            )}
          </div>

          {error && (
            <div className="rounded-[4px] border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-[#A1A1AA]">Label</label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Contractor DB token"
                className="mt-1 w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3 py-2 text-xs text-[#FAFAFA] focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-[#A1A1AA]">TTL (minutes)</label>
              <select
                value={ttlMinutes}
                onChange={(e) => setTtlMinutes(Number(e.target.value))}
                className="mt-1 w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3 py-2 font-mono-tabular text-xs text-[#FAFAFA] focus:border-emerald-500 focus:outline-none"
              >
                <option value={15}>15 minutes</option>
                <option value={60}>1 hour</option>
                <option value={1440}>24 hours</option>
                <option value={10080}>7 days</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#A1A1AA]">Max Views</label>
              <select
                value={maxViews}
                onChange={(e) => setMaxViews(Number(e.target.value))}
                className="mt-1 w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3 py-2 font-mono-tabular text-xs text-[#FAFAFA] focus:border-emerald-500 focus:outline-none"
              >
                <option value={1}>1 view (burn immediately)</option>
                <option value={2}>2 views</option>
                <option value={3}>3 views</option>
              </select>
            </div>
          </div>

          {!preselectedSecret && (
            <div>
              <label className="block text-xs text-[#A1A1AA]">Secret Payload</label>
              <textarea
                required
                rows={2}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Paste ephemeral credential or .env snippet..."
                className="mt-1 w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3 py-2 font-mono-tabular text-xs text-[#FAFAFA] focus:border-emerald-500 focus:outline-none"
              />
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#050507] hover:bg-[#059669] disabled:opacity-60"
            >
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              {submitting ? "Generating..." : "Generate Burn Link"}
            </button>
          </div>
        </form>
      )}

      {/* Share History Table */}
      <div className="overflow-x-auto rounded-[6px] border border-white/[0.08] bg-[#111114]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/[0.08] font-mono-tabular text-[11px] uppercase tracking-wider text-[#71717A]">
            <tr>
              <th className="px-4 py-3 font-medium">Label</th>
              <th className="px-4 py-3 font-medium">Views</th>
              <th className="px-4 py-3 font-medium">Expires</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {shares.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-[#71717A]">
                  No one-time shares created yet.
                </td>
              </tr>
            ) : (
              shares.map((s) => {
                const isBurned = s.consumedAt !== null || s.viewCount >= s.maxViews;
                const isExpired = !isBurned && new Date(s.expiresAt) <= new Date();
                return (
                  <tr key={s.id} className="hover:bg-[#18181C]/60">
                    <td className="px-4 py-3 text-[#FAFAFA]">{s.label || "Untitled Share"}</td>
                    <td className="px-4 py-3 font-mono-tabular text-[#A1A1AA]">
                      {s.viewCount} / {s.maxViews}
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-[#71717A]">
                      {new Date(s.expiresAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-[4px] border px-2 py-0.5 font-mono-tabular text-[10px] ${
                          isBurned
                            ? "border-red-500/30 bg-red-500/10 text-red-400"
                            : isExpired
                              ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                        }`}
                      >
                        {isBurned ? "BURNED" : isExpired ? "EXPIRED" : "ACTIVE"}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
