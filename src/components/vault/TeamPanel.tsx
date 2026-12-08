"use client";

import { useState } from "react";
import { Trash2, UserPlus } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api-client";
import type { MemberItem, OrgRole } from "./types";

interface TeamPanelProps {
  orgId: string;
  currentUserId: string;
  role: OrgRole;
  members: MemberItem[];
  onRefresh: () => Promise<void>;
}

export function TeamPanel({
  orgId,
  currentUserId,
  role,
  members,
  onRefresh,
}: TeamPanelProps) {
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<OrgRole>("MEMBER");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canManage = role === "OWNER" || role === "ADMIN";

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch(`/api/organizations/${orgId}/members`, {
        method: "POST",
        body: JSON.stringify({ email, role: inviteRole }),
      });
      setEmail("");
      await onRefresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to invite member.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRoleChange(memberId: string, nextRole: OrgRole) {
    setError(null);
    try {
      await apiFetch(`/api/organizations/${orgId}/members/${memberId}`, {
        method: "PATCH",
        body: JSON.stringify({ role: nextRole }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to update role.");
    }
  }

  async function handleRemove(memberId: string) {
    setError(null);
    try {
      await apiFetch(`/api/organizations/${orgId}/members/${memberId}`, {
        method: "DELETE",
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to remove member.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-[#FAFAFA]">Team &amp; RBAC</h2>
        <p className="mt-1 text-xs text-[#A1A1AA]">
          Assign least-privilege roles across your organization. Auditors cannot reveal plaintext
          secrets.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[4px] border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300"
        >
          {error}
        </div>
      )}

      {canManage && (
        <form
          onSubmit={handleInvite}
          className="flex flex-col gap-3 rounded-[6px] border border-white/[0.08] bg-[#111114] p-4 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label htmlFor="invite-email" className="block text-xs text-[#A1A1AA]">
              Registered User Email
            </label>
            <input
              id="invite-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teammate@company.com"
              className="mt-1 w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3 py-2 text-xs text-[#FAFAFA] focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="sm:w-44">
            <label htmlFor="invite-role" className="block text-xs text-[#A1A1AA]">
              Role
            </label>
            <select
              id="invite-role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as OrgRole)}
              className="mt-1 w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3 py-2 font-mono-tabular text-xs text-[#FAFAFA] focus:border-emerald-500 focus:outline-none"
            >
              {role === "OWNER" && <option value="OWNER">OWNER</option>}
              <option value="ADMIN">ADMIN</option>
              <option value="MEMBER">MEMBER</option>
              <option value="AUDITOR">AUDITOR</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[4px] bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#050507] hover:bg-[#059669] disabled:opacity-60"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            {submitting ? "Adding..." : "Add Member"}
          </button>
        </form>
      )}

      <div className="overflow-x-auto rounded-[6px] border border-white/[0.08] bg-[#111114]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/[0.08] font-mono-tabular text-[11px] uppercase tracking-wider text-[#71717A]">
            <tr>
              <th className="px-4 py-3 font-medium">Member</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
              {canManage && <th className="px-4 py-3 text-right font-medium">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {members.map((m) => {
              const isSelf = m.userId === currentUserId;
              const isOwnerTarget = m.role === "OWNER";
              const canEditTarget = canManage && !isSelf && (!isOwnerTarget || role === "OWNER");

              return (
                <tr key={m.id} className="hover:bg-[#18181C]/60">
                  <td className="px-4 py-3 font-medium text-[#FAFAFA]">
                    {m.user.name} {isSelf && <span className="text-[#71717A]">(you)</span>}
                  </td>
                  <td className="px-4 py-3 font-mono-tabular text-[#A1A1AA]">{m.user.email}</td>
                  <td className="px-4 py-3">
                    {canEditTarget ? (
                      <select
                        value={m.role}
                        onChange={(e) => handleRoleChange(m.id, e.target.value as OrgRole)}
                        aria-label={`Role for ${m.user.email}`}
                        className="rounded-[4px] border border-white/[0.12] bg-[#050507] px-2.5 py-1 font-mono-tabular text-[11px] text-[#FAFAFA]"
                      >
                        {role === "OWNER" && <option value="OWNER">OWNER</option>}
                        <option value="ADMIN">ADMIN</option>
                        <option value="MEMBER">MEMBER</option>
                        <option value="AUDITOR">AUDITOR</option>
                      </select>
                    ) : (
                      <span className="inline-flex rounded-[4px] border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono-tabular text-[10px] text-emerald-400">
                        {m.role}
                      </span>
                    )}
                  </td>
                  {canManage && (
                    <td className="px-4 py-3 text-right">
                      {canEditTarget && (
                        <button
                          type="button"
                          onClick={() => handleRemove(m.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-red-500/20 bg-red-500/5 px-2.5 py-1 text-[11px] text-red-400 hover:bg-red-500/15"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Remove
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
