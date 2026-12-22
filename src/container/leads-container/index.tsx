"use client";

import { useState, type FormEvent } from "react";
import WorkspaceModal from "@/component/workspace-modal";
import type { WorkspaceContainerProps } from "@/container/workspace-container/types";

const leadStatuses = ["New", "Contacted", "Qualified", "Won", "Lost"];

export default function LeadsContainer({ user }: WorkspaceContainerProps) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [modalNotice, setModalNotice] = useState("");

  function handleCreateLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setModalNotice(
      "Lead creation is not connected because the backend route has not been verified. No data was sent.",
    );
  }

  function showUnavailableAction(action: string) {
    setNotice(`${action} is not connected yet. No data was sent.`);
  }

  return (
    <section className="workspace-page" aria-label="Lead management">
      <div className="page-toolbar">
        <p className="page-description">
          Review and organize leads across your team.
        </p>
        <div className="page-actions">
          <button
            className="button-primary"
            onClick={() => {
              setNotice("");
              setModalNotice("");
              setIsCreateOpen(true);
            }}
            type="button"
          >
            + Add Lead
          </button>
          <button
            className="button-secondary"
            onClick={() => showUnavailableAction("Lead import")}
            type="button"
          >
            Import Leads
          </button>
          <button
            className="button-secondary"
            onClick={() => showUnavailableAction("Lead export")}
            type="button"
          >
            Export Leads
          </button>
        </div>
      </div>

      {notice ? <p className="inline-notice" role="status">{notice}</p> : null}

      <div className="filter-panel">
        <div className="filter-control">
          <label htmlFor="lead-search">Search leads</label>
          <input id="lead-search" placeholder="Name, email or phone" type="search" />
        </div>
        <div className="filter-control">
          <label htmlFor="lead-status">Status</label>
          <select defaultValue="all" id="lead-status">
            <option value="all">All statuses</option>
            {leadStatuses.map((status) => (
              <option key={status} value={status.toLowerCase()}>
                {status}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-control">
          <label htmlFor="lead-source">Source</label>
          <input id="lead-source" placeholder="All sources" type="search" />
        </div>
        {user.role === "SUPER_ADMIN" || user.role === "SUB_ADMIN" ? (
          <>
            <div className="filter-control">
              <label htmlFor="lead-tags">Tags</label>
              <select defaultValue="all" id="lead-tags">
                <option value="all">All tags</option>
              </select>
            </div>
            <div className="filter-control">
              <label htmlFor="lead-agent">Assigned agent</label>
              <select defaultValue="all" id="lead-agent">
                <option value="all">All agents</option>
              </select>
            </div>
          </>
        ) : null}
        <div className="filter-control">
          <label htmlFor="lead-date">Created after</label>
          <input id="lead-date" type="date" />
        </div>
      </div>

      <div className="table-panel">
        <div className="table-scroll">
          <table className="workspace-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Source</th>
                <th>Status</th>
                <th>Tags</th>
                <th>Assigned to</th>
                <th>Created at</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="table-empty" colSpan={9}>
                  No leads are available. Connect a verified lead-list endpoint
                  to load records.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>0 leads shown</span>
          <span>Filters are ready when lead data is connected</span>
        </div>
      </div>

      {isCreateOpen ? (
        <WorkspaceModal
          onClose={() => setIsCreateOpen(false)}
          title="Add Lead"
        >
          <form className="workspace-form" onSubmit={handleCreateLead}>
            <div className="workspace-form-grid">
              <div className="workspace-form-field">
                <label htmlFor="lead-name">Name</label>
                <input id="lead-name" name="name" required />
              </div>
              <div className="workspace-form-field">
                <label htmlFor="lead-email">Email</label>
                <input id="lead-email" name="email" type="email" />
              </div>
              <div className="workspace-form-field">
                <label htmlFor="lead-phone">Phone</label>
                <input id="lead-phone" name="phone" type="tel" />
              </div>
              <div className="workspace-form-field">
                <label htmlFor="lead-source-new">Source</label>
                <input id="lead-source-new" name="source" />
              </div>
              <div className="workspace-form-field">
                <label htmlFor="lead-status-new">Status</label>
                <select defaultValue="New" id="lead-status-new" name="status">
                  {leadStatuses.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="workspace-form-field">
                <label htmlFor="lead-tags-new">Tags</label>
                <input
                  id="lead-tags-new"
                  name="tags"
                  placeholder="Tags will load when connected"
                />
              </div>
            </div>
            <p className="inline-notice">
              The lead API route has not been verified. Submitting will not send
              or save this form.
            </p>
            {modalNotice ? (
              <p className="inline-notice" role="status">{modalNotice}</p>
            ) : null}
            <div className="workspace-form-actions">
              <button
                className="button-secondary"
                onClick={() => setIsCreateOpen(false)}
                type="button"
              >
                Cancel
              </button>
              <button className="button-primary" type="submit">
                Check connection
              </button>
            </div>
          </form>
        </WorkspaceModal>
      ) : null}
    </section>
  );
}
