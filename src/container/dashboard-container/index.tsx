"use client";

import { useEffect, useMemo, useState } from "react";
import {
  type Lead,
  type LeadAgent,
  type LeadStatus,
  useLeads,
} from "@/context/LeadProvider";
import { useUsers } from "@/context/UserProvider";
import {
  type AuditLog,
  useUserAudit,
} from "@/context/UserAuditProvider";
import type { UserRole } from "@/context/LoginProvider";
import type { WorkspaceContainerProps } from "@/container/workspace-container/types";
import "./style.css";

type DashboardContent = {
  metrics: string[];
  panels: string[];
};

const dashboardContent: Record<UserRole, DashboardContent> = {
  SUPER_ADMIN: {
    metrics: ["Total Leads", "Total Users", "Unassigned Leads", "Won Leads"],
    panels: [
      "Lead status distribution",
      "Leads created over time",
      "Agent-wise lead performance",
      "Recent leads",
      "Recent user activity",
    ],
  },
  SUB_ADMIN: {
    metrics: [
      "Total Leads",
      "Unassigned Leads",
      "Assigned Leads",
      "New Leads",
      "Qualified Leads",
      "Won Leads",
      "Lost Leads",
    ],
    panels: [
      "Lead status distribution",
      "Agent performance",
      "Recent leads",
    ],
  },
  SUPPORT_AGENT: {
    metrics: ["My Total Leads", "New Leads", "Qualified", "Won"],
    panels: [
      "My lead status distribution",
      "My recent leads",
      "My recent activities",
      "My conversion performance",
    ],
  },
};

const statuses: { value: LeadStatus; label: string }[] = [
  { value: "NEW", label: "New" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "QUALIFIED", label: "Qualified" },
  { value: "WON", label: "Won" },
  { value: "LOST", label: "Lost" },
];

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not provided"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

export default function DashboardContainer({
  user,
}: WorkspaceContainerProps) {
  const {
    error: leadError,
    getAgents,
    getAllLeads,
    isLoading: isLoadingLeads,
  } = useLeads();
  const {
    error: userError,
    getAllUsers,
    isLoading: isLoadingUsers,
  } = useUsers();
  const {
    error: auditError,
    getAuditLogs,
    isLoading: isLoadingAudit,
  } = useUserAudit();
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [agents, setAgents] = useState<LeadAgent[]>([]);
  const [totalUsers, setTotalUsers] = useState<number | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadDashboard() {
      try {
        const [loadedLeads, userPagination, loadedAgents, loadedAuditLogs] =
          await Promise.all([
            getAllLeads(
              user.role === "SUPPORT_AGENT"
                ? { assignedTo: user.id }
                : undefined,
            ),
            user.role === "SUPER_ADMIN"
              ? getAllUsers(1, 100)
              : Promise.resolve(null),
            user.role === "SUPER_ADMIN" || user.role === "SUB_ADMIN"
              ? getAgents()
              : Promise.resolve(null),
            user.role === "SUPER_ADMIN"
              ? getAuditLogs()
              : Promise.resolve(null),
          ]);

        if (!isMounted) {
          return;
        }

        setLeads(loadedLeads);
        setTotalUsers(userPagination?.total ?? null);
        setAgents(loadedAgents ?? []);
        setAuditLogs(loadedAuditLogs ?? []);
      } catch {
        if (isMounted) {
          setLoadError("Some dashboard data could not be loaded.");
        }
      } finally {
        if (isMounted) {
          setHasLoaded(true);
        }
      }
    }

    void loadDashboard();

    return () => {
      isMounted = false;
    };
  }, [
    getAgents,
    getAllLeads,
    getAllUsers,
    getAuditLogs,
    user.id,
    user.role,
  ]);

  const content = dashboardContent[user.role];
  const availableLeads = leads ?? [];
  const leadCounts = useMemo(() => {
    const counts: Record<LeadStatus, number> = {
      NEW: 0,
      CONTACTED: 0,
      QUALIFIED: 0,
      WON: 0,
      LOST: 0,
    };

    for (const lead of availableLeads) {
      counts[lead.status] += 1;
    }

    return counts;
  }, [availableLeads]);
  const metricValues: Record<string, number | null> = {
    "Total Leads": leads?.length ?? null,
    "Total Users": totalUsers,
    "Unassigned Leads":
      leads?.filter((lead) => !lead.assignedTo).length ?? null,
    "Assigned Leads":
      leads?.filter((lead) => Boolean(lead.assignedTo)).length ?? null,
    "Won Leads": leads?.filter((lead) => lead.status === "WON").length ?? null,
    "New Leads": leads?.filter((lead) => lead.status === "NEW").length ?? null,
    "Qualified Leads":
      leads?.filter((lead) => lead.status === "QUALIFIED").length ?? null,
    "Lost Leads": leads?.filter((lead) => lead.status === "LOST").length ?? null,
    "My Total Leads": leads?.length ?? null,
    Qualified:
      leads?.filter((lead) => lead.status === "QUALIFIED").length ?? null,
    Won: leads?.filter((lead) => lead.status === "WON").length ?? null,
  };
  const hasError = Boolean(leadError || userError || auditError || loadError);
  const isLoading =
    isLoadingLeads || isLoadingUsers || isLoadingAudit || !hasLoaded;
  const recentLeads = [...availableLeads]
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, 5);
  const maxStatusCount = Math.max(1, ...Object.values(leadCounts));
  const recentNotes = availableLeads
    .flatMap((lead) =>
      lead.notes.map((note) => ({
        ...note,
        leadName: lead.name,
      })),
    )
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, 5);
  const recentActivity = [...auditLogs]
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, 5);

  function renderPanel(panel: string) {
    if (panel.toLowerCase().includes("status distribution")) {
      return leads === null ? (
        <div className="chart-empty">
          {isLoading ? "Loading lead data..." : "Lead data is unavailable."}
        </div>
      ) : (
        <div className="dashboard-status-list">
          {statuses.map((status) => {
            const count = leadCounts[status.value];

            return (
              <div className="dashboard-status-row" key={status.value}>
                <span>{status.label}</span>
                <span className="dashboard-status-track">
                  <span
                    className="dashboard-status-bar"
                    style={{
                      width: `${(count / maxStatusCount) * 100}%`,
                    }}
                  />
                </span>
                <strong>{count}</strong>
              </div>
            );
          })}
        </div>
      );
    }

    if (panel.toLowerCase().includes("recent leads")) {
      return leads === null ? (
        <div className="chart-empty">
          {isLoading ? "Loading recent leads..." : "Lead data is unavailable."}
        </div>
      ) : recentLeads.length === 0 ? (
        <div className="chart-empty">No recent leads.</div>
      ) : (
        <ul className="dashboard-list">
          {recentLeads.map((lead) => (
            <li key={lead._id}>
              <span>
                <strong>{lead.name}</strong>
                <small>{lead.email || lead.phone}</small>
              </span>
              <span className="dashboard-list-meta">
                {statuses.find((status) => status.value === lead.status)?.label}
              </span>
            </li>
          ))}
        </ul>
      );
    }

    if (panel.toLowerCase().includes("recent user activity")) {
      return recentActivity.length === 0 ? (
        <div className="chart-empty">
          {isLoading ? "Loading user activity..." : "No user activity found."}
        </div>
      ) : (
        <ul className="dashboard-list">
          {recentActivity.map((item) => (
            <li key={item._id}>
              <span>
                <strong>{item.action}</strong>
                <small>{item.userId}</small>
              </span>
              <span className="dashboard-list-meta">
                {formatDate(item.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      );
    }

    if (panel.toLowerCase().includes("recent activities")) {
      return recentNotes.length === 0 ? (
        <div className="chart-empty">
          {isLoading ? "Loading recent activity..." : "No recent notes found."}
        </div>
      ) : (
        <ul className="dashboard-list">
          {recentNotes.map((note) => (
            <li key={note._id}>
              <span>
                <strong>{note.leadName}</strong>
                <small>{note.message}</small>
              </span>
              <span className="dashboard-list-meta">
                {formatDate(note.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      );
    }

    if (panel.toLowerCase().includes("performance")) {
      return leads === null ? (
        <div className="chart-empty">
          {isLoading ? "Loading performance..." : "Lead data is unavailable."}
        </div>
      ) : agents.length === 0 ? (
        <div className="chart-empty">No agent performance data available.</div>
      ) : (
        <ul className="dashboard-list">
          {agents.map((agent) => (
            <li key={agent._id}>
              <span>
                <strong>{agent.name}</strong>
                <small>{agent.email}</small>
              </span>
              <span className="dashboard-list-meta">
                {
                  availableLeads.filter(
                    (lead) => lead.assignedTo === agent._id,
                  ).length
                }{" "}
                leads
              </span>
            </li>
          ))}
        </ul>
      );
    }

    if (panel.toLowerCase().includes("created over time")) {
      const recentDays = Array.from({ length: 7 }, (_, index) => {
        const date = new Date();
        date.setDate(date.getDate() - (6 - index));
        const key = date.toISOString().slice(0, 10);

        return {
          key,
          label: new Intl.DateTimeFormat(undefined, {
            weekday: "short",
          }).format(date),
          count: availableLeads.filter(
            (lead) => lead.createdAt.slice(0, 10) === key,
          ).length,
        };
      });
      const maxDailyCount = Math.max(
        1,
        ...recentDays.map((day) => day.count),
      );

      return leads === null ? (
        <div className="chart-empty">
          {isLoading ? "Loading lead activity..." : "Lead data is unavailable."}
        </div>
      ) : (
        <div className="dashboard-week-bars">
          {recentDays.map((day) => (
            <div className="dashboard-week-bar-item" key={day.key}>
              <span>{day.count}</span>
              <span className="dashboard-week-bar-track">
                <span
                  className="dashboard-week-bar"
                  style={{
                    height: `${Math.max(4, (day.count / maxDailyCount) * 100)}%`,
                  }}
                />
              </span>
              <small>{day.label}</small>
            </div>
          ))}
        </div>
      );
    }

    if (panel.toLowerCase().includes("conversion performance")) {
      const conversionRate =
        availableLeads.length === 0
          ? 0
          : Math.round(
              (availableLeads.filter((lead) => lead.status === "WON").length /
                availableLeads.length) *
                100,
            );

      return (
        <div className="dashboard-conversion">
          <strong>{leads === null ? "—" : `${conversionRate}%`}</strong>
          <span>of assigned leads marked as won</span>
        </div>
      );
    }

    return (
      <div className="chart-empty">
        {isLoading ? "Loading dashboard data..." : "No data available."}
      </div>
    );
  }

  return (
    <section
      className="workspace-page dashboard-container"
      aria-label={`${user.role} dashboard`}
    >
      {hasError ? (
        <p className="inline-notice inline-notice-error" role="alert">
          Some dashboard data could not be loaded. Check the affected panel for
          details.
        </p>
      ) : null}
      <div className="metric-grid">
        {content.metrics.map((metric) => {
          const value = metricValues[metric] ?? null;

          return (
            <article className="metric-card" key={metric}>
              <span>{metric}</span>
              <strong aria-label={`${metric} value ${value ?? "unavailable"}`}>
                {value ?? (isLoading ? "…" : "—")}
              </strong>
              <small>{value === null ? "Live data unavailable" : "Live data"}</small>
            </article>
          );
        })}
      </div>
      <div className="dashboard-grid">
        {content.panels.map((panel) => (
          <section className="chart-card" key={panel}>
            <h2>{panel}</h2>
            {renderPanel(panel)}
          </section>
        ))}
      </div>
    </section>
  );
}
