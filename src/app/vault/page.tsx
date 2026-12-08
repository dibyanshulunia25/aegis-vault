"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Building2,
  Flame,
  KeyRound,
  Lock,
  LogOut,
  Menu,
  Plus,
  Users,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { AuditPanel } from "@/components/vault/AuditPanel";
import { SecretsPanel } from "@/components/vault/SecretsPanel";
import { SharesPanel } from "@/components/vault/SharesPanel";
import { TeamPanel } from "@/components/vault/TeamPanel";
import type {
  AuditLogItem,
  MemberItem,
  OrganizationItem,
  SecretItem,
  ShareItem,
} from "@/components/vault/types";

type TabKey = "secrets" | "shares" | "team" | "audit";

export default function VaultDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{ id: string; email: string; name: string } | null>(null);
  const [orgs, setOrgs] = useState<OrganizationItem[]>([]);
  const [activeOrgId, setActiveOrgId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<TabKey>("secrets");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [secrets, setSecrets] = useState<SecretItem[]>([]);
  const [shares, setShares] = useState<ShareItem[]>([]);
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [preselectedSecret, setPreselectedSecret] = useState<SecretItem | null>(null);

  // Create Org Modal
  const [showNewOrg, setShowNewOrg] = useState(false);
  const [newOrgName, setNewOrgName] = useState("");

  const activeOrg = orgs.find((o) => o.id === activeOrgId) ?? orgs[0];

  const loadOrgData = useCallback(async (orgId: string) => {
    const [secRes, shareRes, memRes, auditRes] = await Promise.all([
      apiFetch<{ secrets: SecretItem[] }>(`/api/organizations/${orgId}/secrets`),
      apiFetch<{ shares: ShareItem[] }>(`/api/organizations/${orgId}/shares`),
      apiFetch<{ members: MemberItem[] }>(`/api/organizations/${orgId}/members`),
      apiFetch<{ logs: AuditLogItem[] }>(`/api/organizations/${orgId}/audit?limit=50`),
    ]);
    setSecrets(secRes.secrets);
    setShares(shareRes.shares);
    setMembers(memRes.members);
    setAuditLogs(auditRes.logs);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const me = await apiFetch<{
          user: { id: string; email: string; name: string };
          organizations: OrganizationItem[];
        }>("/api/auth/me");
        if (!active) return;
        setUser(me.user);
        setOrgs(me.organizations);
        const firstOrgId = me.organizations[0]?.id ?? "";
        setActiveOrgId(firstOrgId);
        if (firstOrgId) {
          await loadOrgData(firstOrgId);
        }
      } catch {
        if (active) router.replace("/login");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadOrgData, router]);

  async function handleSelectOrg(orgId: string) {
    setActiveOrgId(orgId);
    setMobileNavOpen(false);
    await loadOrgData(orgId);
  }

  async function handleCreateOrg(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch<{ organization: OrganizationItem }>("/api/organizations", {
      method: "POST",
      body: JSON.stringify({ name: newOrgName }),
    });
    setOrgs((prev) => [...prev, res.organization]);
    setNewOrgName("");
    setShowNewOrg(false);
    await handleSelectOrg(res.organization.id);
  }

  async function handleLogout() {
    await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.replace("/login");
  }

  if (loading || !user || !activeOrg) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090B] font-mono-tabular text-xs text-[#71717A]">
        Unlocking workspace...
      </div>
    );
  }

  const navItems: { key: TabKey; label: string; icon: typeof KeyRound }[] = [
    { key: "secrets", label: "Secrets", icon: KeyRound },
    { key: "shares", label: "One-Time Shares", icon: Flame },
    { key: "team", label: "Team & RBAC", icon: Users },
    { key: "audit", label: "Audit Logs", icon: Activity },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-[4px] border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
              <Lock className="h-3 w-3" aria-hidden="true" />
            </span>
            <span className="font-display text-base font-extrabold text-[#FAFAFA]">
              AegisVault
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="text-[#71717A] hover:text-[#FAFAFA] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Organization Switcher */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-mono-tabular uppercase tracking-wider text-[#71717A]">
            <span>Organization</span>
            <button
              type="button"
              onClick={() => setShowNewOrg(true)}
              className="cursor-pointer text-emerald-400 hover:text-emerald-300"
              title="Create organization"
              aria-label="Create organization"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-2 relative">
            <Building2
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]"
              aria-hidden="true"
            />
            <select
              value={activeOrg.id}
              onChange={(e) => handleSelectOrg(e.target.value)}
              aria-label="Active organization"
              className="w-full rounded-[4px] border border-white/[0.08] bg-[#050507] py-2 pl-8 pr-2.5 text-xs text-[#FAFAFA] focus:border-emerald-500 focus:outline-none"
            >
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({o.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Navigation */}
        <nav className="space-y-1" aria-label="Workspace sections">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveTab(item.key);
                  setMobileNavOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-[4px] px-3 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "border border-white/[0.08] bg-[#18181C] text-[#FAFAFA]"
                    : "border border-transparent text-[#A1A1AA] hover:bg-[#111114] hover:text-[#FAFAFA]"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${active ? "text-emerald-400" : "text-[#71717A]"}`}
                  aria-hidden="true"
                />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* User & Sign Out */}
      <div className="border-t border-white/[0.08] pt-4">
        <div className="truncate text-xs font-medium text-[#FAFAFA]">{user.name}</div>
        <div className="truncate font-mono-tabular text-[11px] text-[#71717A]">{user.email}</div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border border-white/[0.08] bg-[#050507] px-3 py-1.5 text-xs text-[#A1A1AA] hover:border-white/[0.16] hover:text-[#FAFAFA]"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#09090B] text-[#FAFAFA]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-white/[0.08] bg-[#111114] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 border-r border-white/[0.08] bg-[#111114]">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/70"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-white/[0.08] bg-[#09090B] px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-[4px] border border-white/[0.08] p-1.5 text-[#A1A1AA] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="font-mono-tabular text-xs text-[#A1A1AA]">
              {activeOrg.name}
            </span>
            <span className="rounded-[4px] border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono-tabular text-[10px] text-emerald-400">
              {activeOrg.role}
            </span>
          </div>

          <span className="hidden font-mono-tabular text-[11px] text-[#71717A] sm:inline">
            AES-256-GCM · ORG SCOPED
          </span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-5 sm:p-8">
          {activeTab === "secrets" && (
            <SecretsPanel
              orgId={activeOrg.id}
              role={activeOrg.role}
              secrets={secrets}
              onRefresh={() => loadOrgData(activeOrg.id)}
              onQuickShare={(secret) => {
                setPreselectedSecret(secret);
                setActiveTab("shares");
              }}
            />
          )}

          {activeTab === "shares" && (
            <SharesPanel
              orgId={activeOrg.id}
              role={activeOrg.role}
              shares={shares}
              preselectedSecret={preselectedSecret}
              onClearPreselected={() => setPreselectedSecret(null)}
              onRefresh={() => loadOrgData(activeOrg.id)}
            />
          )}

          {activeTab === "team" && (
            <TeamPanel
              orgId={activeOrg.id}
              currentUserId={user.id}
              role={activeOrg.role}
              members={members}
              onRefresh={() => loadOrgData(activeOrg.id)}
            />
          )}

          {activeTab === "audit" && <AuditPanel logs={auditLogs} />}
        </main>
      </div>

      {/* New Organization Modal */}
      {showNewOrg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-[6px] border border-white/[0.12] bg-[#111114] p-6">
            <h3 className="font-display text-lg font-bold text-[#FAFAFA]">New Organization</h3>
            <form onSubmit={handleCreateOrg} className="mt-4 space-y-4">
              <input
                type="text"
                required
                minLength={2}
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="Platform Security"
                className="w-full rounded-[4px] border border-white/[0.12] bg-[#050507] px-3 py-2 text-xs text-[#FAFAFA] focus:border-emerald-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewOrg(false)}
                  className="cursor-pointer rounded-[4px] border border-white/[0.12] px-3 py-1.5 text-xs text-[#A1A1AA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cursor-pointer rounded-[4px] bg-[#10B981] px-4 py-1.5 text-xs font-semibold text-[#050507] hover:bg-[#059669]"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
