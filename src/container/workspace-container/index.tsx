"use client";

import { useEffect, type ComponentType } from "react";
import { usePathname, useRouter } from "next/navigation";
import Navbar, { type WorkspaceMenuKey } from "@/component/navbar";
import WorkspaceHeader from "@/component/workspace-header";
import { useAuth } from "@/context/LoginProvider";
import DashboardContainer from "@/container/dashboard-container";
import UsersContainer from "@/container/users-container";
import LeadsContainer from "@/container/leads-container";
import TagsContainer from "@/container/tags-container";
import AuditLogsContainer from "@/container/audit-logs-container";
import MyLeadsContainer from "@/container/my-leads-container";
import MyProfileContainer from "@/container/my-profile-container";
import { getWorkspacePath } from "@/lib/workspace-routes";
import type { WorkspaceContainerProps } from "./types";
import "@/container/shared/workspace-content.css";
import "./style.css";

const containers: Record<
  WorkspaceMenuKey,
  ComponentType<WorkspaceContainerProps>
> = {
  dashboard: DashboardContainer,
  users: UsersContainer,
  leads: LeadsContainer,
  tags: TagsContainer,
  "audit-logs": AuditLogsContainer,
  "my-leads": MyLeadsContainer,
  profile: MyProfileContainer,
};

const pageTitles: Record<WorkspaceMenuKey, string> = {
  dashboard: "Dashboard",
  users: "Users",
  leads: "Leads",
  tags: "Tags",
  "audit-logs": "Audit Logs",
  "my-leads": "My Leads",
  profile: "My Profile",
};

export default function WorkspaceContainer() {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isLoading, logout, user } = useAuth();
  const requestedSection = pathname.split("/").filter(Boolean).slice(-1)[0];
  const requestedItem =
    requestedSection &&
    Object.prototype.hasOwnProperty.call(containers, requestedSection)
      ? (requestedSection as WorkspaceMenuKey)
      : "dashboard";

  const availableItems: WorkspaceMenuKey[] = user
    ? user.role === "SUPER_ADMIN"
      ? ["dashboard", "users", "leads", "tags", "audit-logs", "profile"]
      : user.role === "SUB_ADMIN"
        ? ["dashboard", "leads", "tags", "profile"]
        : ["dashboard", "my-leads", "profile"]
    : [];
  const currentItem = availableItems.includes(requestedItem)
    ? requestedItem
    : "dashboard";

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (!isAuthenticated || !user) {
      router.replace("/login");
      return;
    }

    const targetPath = getWorkspacePath(user.role, currentItem);
    if (pathname !== targetPath) {
      router.replace(targetPath);
    }
  }, [currentItem, isAuthenticated, isLoading, pathname, router, user]);

  if (!user) {
    return <main className="workspace-loading">Opening your workspace...</main>;
  }

  const ActiveContainer = containers[currentItem];

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <div className="workspace-shell">
      <Navbar
        activeItem={currentItem}
        onLogout={handleLogout}
        onNavigate={(item) => router.push(getWorkspacePath(user.role, item))}
        user={user}
        variant="role"
      />
      <main className="workspace-main">
        <WorkspaceHeader title={pageTitles[currentItem]} user={user} />
        <ActiveContainer
          key={currentItem}
          onLogout={handleLogout}
          user={user}
        />
      </main>
    </div>
  );
}
