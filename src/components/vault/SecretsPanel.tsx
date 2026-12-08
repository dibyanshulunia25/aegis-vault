"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Eye,
  Flame,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api-client";
import type { OrgRole, SecretItem } from "./types";

interface SecretsPanelProps {
  orgId: string;
  role: OrgRole;
  secrets: SecretItem[];
  onRefresh: () => Promise<void>;
  onQuickShare: (secret: SecretItem) => void;
}

export function SecretsPanel({
  orgId,
  role,
  secrets,
  onRefresh,
  onQuickShare,
}: SecretsPanelProps) {
  const [search, setSearch] = useState("");
  const [envFilter, setEnvFilter] = useState<string>("all");
  const [error, setError] = useState<string | null>(null);

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [environment, setEnvironment] = useState<"production" | "staging" | "development">("production");
  const [description, setDescription] = useState("");
  const [value, setValue] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Reveal modal
  const [revealed, setRevealed] = useState<{
    name: string;
    environment: string;
    version: number;
    value: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Rotate modal
  const [rotatingSecret, setRotatingSecret] = useState<SecretItem | null>(null);
  const [rotateValue, setRotateValue] = useState("");

  const canWrite = role === "OWNER" || role === "ADMIN" || role === "MEMBER";
  const canRevoke = role === "OWNER" || role === "ADMIN";

  const filtered = secrets.filter((s) => {
    const matchesEnv = envFilter === "all" || s.environment === envFilter;
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.description ?? "").toLowerCase().includes(search.toLowerCase());
    return matchesEnv && matchesSearch;
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch(`/api/organizations/${orgId}/secrets`, {
        method: "POST",
        body: JSON.stringify({
          name,
          environment,
          description: description || undefined,
          value,
        }),
      });
      setName("");
      setDescription("");
      setValue("");
      setShowCreate(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to create secret.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReveal(secret: SecretItem) {
    setError(null);
    try {
      const data = await apiFetch<{
        name: string;
        environment: string;
        version: number;
        value: string;
      }>(`/api/organizations/${orgId}/secrets/${secret.id}/reveal`, {
        method: "POST",
      });
      setRevealed(data);
      setCopied(false);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to reveal secret.");
    }
  }

  async function handleRotate(e: React.FormEvent) {
    e.preventDefault();
    if (!rotatingSecret) return;
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch(`/api/organizations/${orgId}/secrets/${rotatingSecret.id}/rotate`, {
        method: "POST",
        body: JSON.stringify({ value: rotateValue }),
      });
      setRotatingSecret(null);
      setRotateValue("");
      await onRefresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to rotate secret.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRevoke(secret: SecretItem) {
    setError(null);
    try {
      await apiFetch(`/api/organizations/${orgId}/secrets/${secret.id}`, {
        method: "DELETE",
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to revoke secret.");
    }
  }

  async function copyRevealed() {
    if (!revealed) return;
    await navigator.clipboard.writeText(revealed.value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-[#FAFAFA]">Encrypted Secrets</h2>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            All secret values are encrypted at rest with AES-256-GCM and a per-record IV.
          </p>
        </div>

        {canWrite && (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-[#10B981] px-3.5 py-2 text-xs font-semibold text-[#050507] transition-colors hover:bg-[#059669]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Secret
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[4px] border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300"
        >
          {error}
        </div>
      )}

      {/* Search & Environment Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by key name..."
            aria-label="Filter secrets"
            className="w-full rounded-[4px] border border-white/[0.08] bg-[#111114] py-2 pl-9 pr-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-[4px] border border-white/[0.08] bg-[#111114] p-1">
          {["all", "production", "staging", "development"].map((env) => (
            <button
              key={env}
              type="button"
              onClick={() => setEnvFilter(env)}
              className={`cursor-pointer rounded-[3px] px-3 py-1.5 font-mono-tabular text-[11px] capitalize transition-colors ${
                envFilter === env
                  ? "bg-[#18181C] text-[#FAFAFA]"
                  : "text-[#71717A] hover:text-[#A1A1AA]"
              }`}
            >
              {env}
            </button>
          ))}
        </div>
      </div>

      {/* Secrets Table */}
      <div className="overflow-x-auto rounded-[6px] border border-white/[0.08] bg-[#111114]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/[0.08] font-mono-tabular text-[11px] uppercase tracking-wider text-[#71717A]">
            <tr>
              <th className="px-4 py-3 font-medium">Key Name</th>
              <th className="px-4 py-3 font-medium">Env</th>
              <th className="px-4 py-3 font-medium">Prefix</th>
              <th className="px-4 py-3 font-medium">Ver</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-xs text-[#71717A]">
                  No secrets found in this filter.
                </td>
              </tr>
            ) : (
              filtered.map((secret) => {
                const isRevoked = secret.status === "REVOKED";
                return (
                  <tr key={secret.id} className="transition-colors hover:bg-[#18181C]/60">
                    <td className="px-4 py-3">
                      <div className="font-mono-tabular font-medium text-[#FAFAFA]">
                        {secret.name}
                      </div>
                      {secret.description && (
                        <div className="mt-0.5 text-[11px] text-[#71717A]">
                          {secret.description}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-[#A1A1AA]">
                      {secret.environment}
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-[#A1A1AA]">
                      {secret.keyPrefix}
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-[#71717A]">
                      v{secret.version}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-[4px] border px-2 py-0.5 font-mono-tabular text-[10px] font-medium ${
                          secret.status === "ACTIVE"
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                            : secret.status === "ROTATED"
                              ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                              : "border-red-500/30 bg-red-500/10 text-red-400"
                        }`}
                      >
                        {secret.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {canWrite && !isRevoked && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleReveal(secret)}
                              title="Reveal secret"
                              className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-white/[0.08] bg-[#09090B] px-2 py-1 text-[11px] text-[#FAFAFA] hover:border-emerald-500/40"
                            >
                              <Eye className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                              Reveal
                            </button>
                            <button
                              type="button"
                              onClick={() => setRotatingSecret(secret)}
                              title="Rotate secret"
                              className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-white/[0.08] bg-[#09090B] px-2 py-1 text-[11px] text-[#A1A1AA] hover:text-[#FAFAFA]"
                            >
                              <RefreshCw className="h-3 w-3" aria-hidden="true" />
                              Rotate
                            </button>
                            <button
                              type="button"
                              onClick={() => onQuickShare(secret)}
                              title="Create one-time share"
                              className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-white/[0.08] bg-[#09090B] px-2 py-1 text-[11px] text-[#A1A1AA] hover:text-amber-300"
                            >
                              <Flame className="h-3 w-3" aria-hidden="true" />
                              Share
                            </button>
                          </>
                        )}
                        {canRevoke && !isRevoked && (
                          <button
                            type="button"
                            onClick={() => handleRevoke(secret)}
                            title="Revoke secret"
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-red-500/20 bg-red-500/5 px-2 py-1 text-[11px] text-red-400 hover:bg-red-500/15"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            Revoke
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create Secret Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-[6px] border border-white/[0.12] bg-[#111114] p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#FAFAFA]">Store Encrypted Secret</h3>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="cursor-pointer text-[#71717A] hover:text-[#FAFAFA]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs text-[#A1A1AA]">Key Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value.toUpperCase())}
                  placeholder="STRIPE_SECRET_KEY"
                  className="mt-1 w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3 py-2 font-mono-tabular text-xs text-[#FAFAFA] focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-[#A1A1AA]">Environment</label>
                <select
                  value={environment}
                  onChange={(e) =>
                    setEnvironment(e.target.value as "production" | "staging" | "development")
                  }
                  className="mt-1 w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3 py-2 font-mono-tabular text-xs text-[#FAFAFA] focus:border-emerald-500 focus:outline-none"
                >
                  <option value="production">production</option>
                  <option value="staging">staging</option>
                  <option value="development">development</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#A1A1AA]">Description (optional)</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Primary billing webhook secret"
                  className="mt-1 w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3 py-2 text-xs text-[#FAFAFA] focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-[#A1A1AA]">Secret Value</label>
                <textarea
                  required
                  rows={3}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="sk_live_..."
                  className="mt-1 w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3 py-2 font-mono-tabular text-xs text-[#FAFAFA] focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="cursor-pointer rounded-[4px] border border-white/[0.12] px-3.5 py-2 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="cursor-pointer rounded-[4px] bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#050507] hover:bg-[#059669] disabled:opacity-60"
                >
                  {submitting ? "Encrypting..." : "Encrypt & Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reveal Modal */}
      {revealed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-lg rounded-[6px] border border-emerald-500/30 bg-[#111114] p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-mono-tabular text-sm font-semibold text-[#FAFAFA]">
                  {revealed.name}
                </h3>
                <p className="mt-0.5 font-mono-tabular text-[11px] text-[#71717A]">
                  {revealed.environment} · v{revealed.version} · Audited
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRevealed(null)}
                className="cursor-pointer text-[#71717A] hover:text-[#FAFAFA]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-[4px] border border-white/[0.12] bg-[#050507] p-4">
              <pre className="overflow-x-auto whitespace-pre-wrap break-all font-mono-tabular text-xs text-emerald-300">
                {revealed.value}
              </pre>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={copyRevealed}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#050507] hover:bg-[#059669]"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy Plaintext"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rotate Modal */}
      {rotatingSecret && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-[6px] border border-white/[0.12] bg-[#111114] p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#FAFAFA]">
                Rotate {rotatingSecret.name}
              </h3>
              <button
                type="button"
                onClick={() => setRotatingSecret(null)}
                className="cursor-pointer text-[#71717A] hover:text-[#FAFAFA]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 text-xs text-[#A1A1AA]">
              Re-encrypts with a fresh 12-byte IV and increments version to v
              {rotatingSecret.version + 1}.
            </p>
            <form onSubmit={handleRotate} className="mt-4 space-y-4">
              <textarea
                required
                rows={3}
                value={rotateValue}
                onChange={(e) => setRotateValue(e.target.value)}
                placeholder="Enter new secret value..."
                className="w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3 py-2 font-mono-tabular text-xs text-[#FAFAFA] focus:border-emerald-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRotatingSecret(null)}
                  className="cursor-pointer rounded-[4px] border border-white/[0.12] px-3.5 py-2 text-xs text-[#A1A1AA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="cursor-pointer rounded-[4px] bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#050507] hover:bg-[#059669]"
                >
                  {submitting ? "Rotating..." : "Confirm Rotation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
