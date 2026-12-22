import type { UserRole } from "@/context/LoginProvider";
import type { WorkspaceContainerProps } from "@/container/workspace-container/types";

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

export default function DashboardContainer({
  user,
}: WorkspaceContainerProps) {
  const content = dashboardContent[user.role];

  return (
    <section className="workspace-page" aria-label={`${user.role} dashboard`}>
      <div className="metric-grid">
        {content.metrics.map((metric) => (
          <article className="metric-card" key={metric}>
            <span>{metric}</span>
            <strong aria-label={`${metric} value unavailable`}>—</strong>
            <small>Awaiting live data</small>
          </article>
        ))}
      </div>
      <div className="dashboard-grid">
        {content.panels.map((panel) => (
          <section className="chart-card" key={panel}>
            <h2>{panel}</h2>
            <div className="chart-empty">
              Dashboard data will appear when reporting is connected.
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
