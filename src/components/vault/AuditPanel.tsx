"use client";

import type { AuditLogItem } from "./types";

export function AuditPanel({ logs }: { logs: AuditLogItem[] }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-[#FAFAFA]">Immutable Audit Ledger</h2>
        <p className="mt-1 text-xs text-[#A1A1AA]">
          Append-only record of authentication, secret access, rotations, and ephemeral share burns.
        </p>
      </div>

      <div className="overflow-x-auto rounded-[6px] border border-white/[0.08] bg-[#111114]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/[0.08] font-mono-tabular text-[11px] uppercase tracking-wider text-[#71717A]">
            <tr>
              <th className="px-4 py-3 font-medium">Timestamp</th>
              <th className="px-4 py-3 font-medium">Action</th>
              <th className="px-4 py-3 font-medium">Actor</th>
              <th className="px-4 py-3 font-medium">Target</th>
              <th className="px-4 py-3 font-medium">Request ID</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#71717A]">
                  No audit events recorded yet.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#18181C]/60">
                  <td className="whitespace-nowrap px-4 py-3 font-mono-tabular text-[#71717A]">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-mono-tabular text-emerald-400">{log.action}</td>
                  <td className="px-4 py-3 text-[#FAFAFA]">
                    {log.actor ? log.actor.email : "Anonymous / Ephemeral"}
                  </td>
                  <td className="px-4 py-3 font-mono-tabular text-[#A1A1AA]">
                    {log.targetType}
                    {log.targetId ? `:${log.targetId.slice(0, 8)}` : ""}
                  </td>
                  <td className="px-4 py-3 font-mono-tabular text-[#71717A]">
                    {log.requestId.slice(0, 12)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
