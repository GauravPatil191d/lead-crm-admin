"use client";

import { useEffect, useMemo, useState } from "react";
import { useUserAudit } from "@/context/UserAuditProvider";
import type { WorkspaceContainerProps } from "@/container/workspace-container/types";
import "./style.css";

function formatDateTime(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not provided"
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

export default function AuditLogsContainer(_: WorkspaceContainerProps) {
  const { error, getAuditLogs, isLoading, logs } = useUserAudit();
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    void getAuditLogs();
  }, [getAuditLogs]);

  const actions = useMemo(
    () => [...new Set(logs.map((log) => log.action))].sort(),
    [logs],
  );

  const visibleLogs = useMemo(() => {
    const query = search.trim().toLowerCase();

    return logs.filter((log) => {
      const logDate = log.createdAt.slice(0, 10);
      const matchesSearch =
        !query ||
        `${log.name ?? ""} ${log.email ?? ""} ${log.role ?? ""} ${log.action}`
          .toLowerCase()
          .includes(query);
      const matchesAction =
        actionFilter === "all" || log.action === actionFilter;
      const matchesFromDate = !fromDate || logDate >= fromDate;
      const matchesToDate = !toDate || logDate <= toDate;

      return (
        matchesSearch &&
        matchesAction &&
        matchesFromDate &&
        matchesToDate
      );
    });
  }, [actionFilter, fromDate, logs, search, toDate]);

  return (
    <section className="workspace-page audit-logs-container" aria-label="Audit logs">
      <div className="page-toolbar">
        <p className="page-description">
          Review recorded user activity across the system.
        </p>
      </div>

      {error ? (
        <p className="inline-notice inline-notice-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="filter-panel">
        <div className="filter-control">
          <label htmlFor="audit-search">Search name, email, role or action</label>
          <input
            id="audit-search"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, email, role or action"
            type="search"
            value={search}
          />
        </div>
        <div className="filter-control">
          <label htmlFor="audit-action">Activity type</label>
          <select
            id="audit-action"
            onChange={(event) => setActionFilter(event.target.value)}
            value={actionFilter}
          >
            <option value="all">All activity</option>
            {actions.map((action) => (
              <option key={action} value={action}>
                {action}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-control">
          <label htmlFor="audit-date-from">From date</label>
          <input
            id="audit-date-from"
            onChange={(event) => setFromDate(event.target.value)}
            type="date"
            value={fromDate}
          />
        </div>
        <div className="filter-control">
          <label htmlFor="audit-date-to">To date</label>
          <input
            id="audit-date-to"
            onChange={(event) => setToDate(event.target.value)}
            type="date"
            value={toDate}
          />
        </div>
      </div>

      <div className="table-panel">
        <div className="table-scroll">
          <table className="workspace-table">
            <thead>
              <tr>
                <th>User name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Action</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {visibleLogs.length === 0 ? (
                <tr>
                  <td className="table-empty" colSpan={5}>
                    {isLoading
                      ? "Loading audit records..."
                      : error
                        ? "Audit records could not be loaded."
                        : logs.length === 0
                          ? "No audit records were returned."
                          : "No records match the selected filters."}
                  </td>
                </tr>
              ) : (
                visibleLogs.map((log) => (
                  <tr key={log._id}>
                    <td>{log.name || "Name unavailable"}</td>
                    <td>{log.email || "Email unavailable"}</td>
                    <td>{log.role || "Role unavailable"}</td>
                    <td>{log.action}</td>
                    <td>{formatDateTime(log.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>{visibleLogs.length} of {logs.length} records shown</span>
          <span>Activity data returned by the audit service</span>
        </div>
      </div>
    </section>
  );
}
