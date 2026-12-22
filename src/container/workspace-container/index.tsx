"use client";

import { useEffect, useState, type ComponentType } from "react";
import { useRouter } from "next/navigation";
import Navbar, { type WorkspaceMenuKey } from "@/component/navbar";
import { useAuth } from "@/context/LoginProvider";
import DashboardContainer from "@/container/dashboard-container";
import UsersContainer from "@/container/users-container";
import LeadsContainer from "@/container/leads-container";
import TagsContainer from "@/container/tags-container";
import AuditLogsContainer from "@/container/audit-logs-container";
import MyLeadsContainer from "@/container/my-leads-container";
import MyProfileContainer from "@/container/my-profile-container";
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
  const { isAuthenticated, isLoading, logout, user } = useAuth();
  const [activeItem, setActiveItem] =
    useState<WorkspaceMenuKey>("dashboard");

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthenticated, isLoading, router]);

  if (!user) {
    return <main className="workspace-loading">Opening your workspace...</main>;
  }

  const availableItems: WorkspaceMenuKey[] =
    user.role === "SUPER_ADMIN"
      ? ["dashboard", "users", "leads", "tags", "audit-logs", "profile"]
      : user.role === "SUB_ADMIN"
        ? ["dashboard", "leads", "tags", "profile"]
        : ["dashboard", "my-leads", "profile"];
  const currentItem = availableItems.includes(activeItem)
    ? activeItem
    : "dashboard";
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
        onNavigate={setActiveItem}
        user={user}
        variant="role"
      />
      <main className="workspace-main">
        <header className="workspace-header">
          <div>
            <p className="workspace-eyebrow">ITR LEAD MANAGEMENT</p>
            <h1>{pageTitles[currentItem]}</h1>
          </div>
          <span className="workspace-role">{user.role.replaceAll("_", " ")}</span>
        </header>
        <ActiveContainer
          key={currentItem}
          onLogout={handleLogout}
          user={user}
        />
      </main>
    </div>
  );
}
