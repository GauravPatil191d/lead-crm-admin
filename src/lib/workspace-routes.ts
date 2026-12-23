import type { UserRole } from "@/context/LoginProvider";

export type WorkspaceMenuKey =
  | "dashboard"
  | "users"
  | "leads"
  | "tags"
  | "audit-logs"
  | "my-leads"
  | "profile";

const roleSegments: Record<UserRole, string> = {
  SUPER_ADMIN: "superadmin",
  SUB_ADMIN: "admin",
  SUPPORT_AGENT: "support",
};

export function getWorkspacePath(
  role: UserRole,
  section: WorkspaceMenuKey,
) {
  return `/${roleSegments[role]}/${section}`;
}
