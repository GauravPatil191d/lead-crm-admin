import type { AuthUser } from "@/context/LoginProvider";

export interface WorkspaceContainerProps {
  user: AuthUser;
  onLogout: () => void;
}
