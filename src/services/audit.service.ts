import * as auditRepo from "@/repositories/audit.repository";
import { ALL_ROLES, requireOrgRole } from "./rbac.service";

export async function listAuditLogs(
  userId: string,
  organizationId: string,
  limit = 50,
  cursor?: string,
) {
  await requireOrgRole(userId, organizationId, ALL_ROLES);
  return auditRepo.listAuditLogsByOrg(organizationId, limit, cursor);
}
