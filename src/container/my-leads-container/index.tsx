"use client";

import { useState } from "react";
import type { WorkspaceContainerProps } from "@/container/workspace-container/types";

const leadStatuses = [
  "All",
  "New",
  "Contacted",
  "Qualified",
  "Won",
  "Lost",
];

export default function MyLeadsContainer(_: WorkspaceContainerProps) {
  const [activeStatus, setActiveStatus] = useState("All");

  return (
    <section className="workspace-page" aria-label="My leads">
      <div className="page-toolbar">
        <div>
          <p className="page-description">
            View and follow up on leads assigned to your account.
          </p>
        </div>
      </div>

      <div className="filter-panel">
        <div className="filter-control">
          <label htmlFor="my-lead-search">Search leads</label>
          <input
            id="my-lead-search"
            placeholder="Name, email or phone"
            type="search"
          />
        </div>
        <div className="filter-control">
          <label htmlFor="my-lead-source">Source</label>
          <input
            id="my-lead-source"
            placeholder="All sources"
            type="search"
          />
        </div>
        <div className="filter-control">
          <label htmlFor="my-lead-date">Created after</label>
          <input id="my-lead-date" type="date" />
        </div>
      </div>

      <div className="status-tabs" aria-label="Filter leads by status">
        {leadStatuses.map((status) => (
          <button
            aria-pressed={activeStatus === status}
            className={
              activeStatus === status
                ? "status-tab status-tab-active"
                : "status-tab"
            }
            key={status}
            onClick={() => setActiveStatus(status)}
            type="button"
          >
            {status}
          </button>
        ))}
      </div>

      <div className="table-panel">
        <div className="table-scroll">
          <table className="workspace-table">
            <thead>
              <tr>
                <th>Lead</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Source</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="table-empty" colSpan={6}>
                  No assigned leads are available. This view will only display
                  records assigned to the signed-in agent.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>0 leads shown</span>
          <span>{activeStatus} leads</span>
        </div>
      </div>
    </section>
  );
}
