"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import TagPicker from "@/component/tag-picker";
import WorkspaceModal from "@/component/workspace-modal";
import {
  type LeadAgent,
  type LeadTag,
  type Lead,
  type LeadStatus,
  useLeads,
} from "@/context/LeadProvider";
import { type CreatedUser, useUsers } from "@/context/UserProvider";
import type { WorkspaceContainerProps } from "@/container/workspace-container/types";
import "./style.css";

const leadStatuses: { value: LeadStatus; label: string }[] = [
  { value: "NEW", label: "New" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "QUALIFIED", label: "Qualified" },
  { value: "WON", label: "Won" },
  { value: "LOST", label: "Lost" },
];

const statusLabels: Record<LeadStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  QUALIFIED: "Qualified",
  WON: "Won",
  LOST: "Lost",
};

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not provided"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function isLeadStatus(value: string): value is LeadStatus {
  return leadStatuses.some((status) => status.value === value);
}

function normalizeAgents(
  agents: Array<LeadAgent | CreatedUser>,
): LeadAgent[] {
  return agents.flatMap((agent) => {
    const id = agent._id ?? ("id" in agent ? agent.id : undefined);

    return id
      ? [{ _id: id, name: agent.name, email: agent.email, role: agent.role }]
      : [];
  });
}

export default function LeadsContainer({ user }: WorkspaceContainerProps) {
  const {
    assignLead,
    createLead,
    deleteLead,
    error,
    exportLeadsToExcel,
    getAgents,
    getAllLeads,
    getTags,
    isLoading,
    reassignLead,
    success,
    updateLead,
  } = useLeads();
  const {
    error: supportAgentError,
    getSupportAgents,
  } = useUsers();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [tags, setTags] = useState<LeadTag[]>([]);
  const [agents, setAgents] = useState<LeadAgent[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("");
  const [tagFilter, setTagFilter] = useState("all");
  const [assignedFilter, setAssignedFilter] = useState("all");
  const [createdAfter, setCreatedAfter] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const canManageAssignments =
    user.role === "SUPER_ADMIN" || user.role === "SUB_ADMIN";
  const canManageLeads = canManageAssignments;

  useEffect(() => {
    let isMounted = true;
    const agentsRequest = !canManageAssignments
      ? Promise.resolve(null)
      : user.role === "SUPER_ADMIN"
        ? getSupportAgents()
        : getAgents();

    void Promise.all([getAllLeads(), getTags(), agentsRequest]).then(
      ([loadedLeads, loadedTags, loadedAgents]) => {
        if (!isMounted) {
          return;
        }
        if (loadedLeads) {
          setLeads(loadedLeads);
        }
        if (loadedTags) {
          setTags(loadedTags);
        }
        if (loadedAgents) {
          setAgents(normalizeAgents(loadedAgents));
        }
      },
    );

    return () => {
      isMounted = false;
    };
  }, [
    canManageAssignments,
    getAgents,
    getAllLeads,
    getSupportAgents,
    getTags,
    user.role,
  ]);

  const visibleLeads = useMemo(() => {
    const query = search.trim().toLowerCase();

    return leads.filter((lead) => {
      const matchesSearch =
        !query ||
        `${lead.name} ${lead.email} ${lead.phone}`.toLowerCase().includes(query);
      const matchesStatus =
        statusFilter === "all" || lead.status === statusFilter;
      const matchesSource =
        !sourceFilter ||
        lead.source.toLowerCase().includes(sourceFilter.trim().toLowerCase());
      const matchesTag =
        tagFilter === "all" ||
        lead.tags.includes(tagFilter) ||
        tags.some(
          (tag) =>
            tag._id === tagFilter &&
            lead.tags.includes(tag.name),
        );
      const matchesAssigned =
        assignedFilter === "all" ||
        (assignedFilter === "unassigned" && !lead.assignedTo) ||
        lead.assignedTo === assignedFilter;
      const matchesCreatedAfter =
        !createdAfter || lead.createdAt.slice(0, 10) >= createdAfter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesSource &&
        matchesTag &&
        matchesAssigned &&
        matchesCreatedAfter
      );
    });
  }, [
    assignedFilter,
    createdAfter,
    leads,
    search,
    sourceFilter,
    statusFilter,
    tagFilter,
    tags,
  ]);

  async function handleCreateLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const status = leadStatuses.find(
      (item) => item.value === formData.get("status"),
    )?.value;

    if (!status) {
      return;
    }

    const createdLead = await createLead({
      name: String(formData.get("name") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      source: String(formData.get("source") ?? "").trim(),
      status,
      tags: formData.getAll("tags").map(String),
    });

    if (createdLead) {
      setLeads((currentLeads) => [
        createdLead,
        ...currentLeads.filter((lead) => lead._id !== createdLead._id),
      ]);
      setIsCreateOpen(false);
    }
  }

  async function handleUpdateLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingLead) {
      return;
    }

    const formData = new FormData(event.currentTarget);
    const status = leadStatuses.find(
      (item) => item.value === formData.get("status"),
    )?.value;

    if (!status) {
      return;
    }

    const updatedLead = await updateLead(editingLead._id, {
      name: String(formData.get("name") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      source: String(formData.get("source") ?? "").trim(),
      status,
      tags: formData.getAll("tags").map(String),
    });

    if (updatedLead) {
      setLeads((currentLeads) =>
        currentLeads.map((lead) =>
          lead._id === updatedLead._id ? updatedLead : lead,
        ),
      );
      setEditingLead(null);
    }
  }

  async function handleStatusChange(lead: Lead, status: LeadStatus) {
    const updatedLead = await updateLead(lead._id, { status });

    if (updatedLead) {
      setLeads((currentLeads) =>
        currentLeads.map((item) =>
          item._id === updatedLead._id ? updatedLead : item,
        ),
      );
    }
  }

  async function handleAssignmentChange(lead: Lead, agentId: string) {
    if (!agentId || agentId === lead.assignedTo) {
      return;
    }

    const payload = { leadId: lead._id, agentId };
    const updated = lead.assignedTo
      ? await reassignLead(payload)
      : await assignLead(payload);

    if (updated) {
      setLeads((currentLeads) =>
        currentLeads.map((item) =>
          item._id === lead._id
            ? { ...item, assignedTo: agentId }
            : item,
        ),
      );
    }
  }

  async function handleDeleteLead(lead: Lead) {
    if (!window.confirm(`Delete the lead "${lead.name}"?`)) {
      return;
    }

    if (await deleteLead(lead._id)) {
      setLeads((currentLeads) =>
        currentLeads.filter((item) => item._id !== lead._id),
      );
    }
  }

  return (
    <section className="workspace-page leads-container" aria-label="Lead management">
      <div className="page-toolbar">
        <p className="page-description">
          Review, organize, and update leads across your team.
        </p>
        <div className="page-actions">
          {canManageLeads ? (
            <button
              className="button-primary"
              disabled={isLoading}
              onClick={() => setIsCreateOpen(true)}
              type="button"
            >
              + Add Lead
            </button>
          ) : null}
          <button
            className="button-secondary"
            disabled
            title="Bulk lead import is not available yet."
            type="button"
          >
            Import Leads
          </button>
          {canManageLeads ? (
            <button
              className="button-secondary"
              disabled={isLoading}
              onClick={() => void exportLeadsToExcel()}
              type="button"
            >
              Export Leads
            </button>
          ) : null}
        </div>
      </div>

      {success ? (
        <p className="inline-notice" role="status">{success}</p>
      ) : null}
      {error ? (
        <p className="inline-notice inline-notice-error" role="alert">
          {error}
        </p>
      ) : null}
      {supportAgentError ? (
        <p className="inline-notice inline-notice-error" role="alert">
          {supportAgentError}
        </p>
      ) : null}

      <div className="filter-panel">
        <div className="filter-control">
          <label htmlFor="lead-search">Search leads</label>
          <input
            id="lead-search"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, email or phone"
            type="search"
            value={search}
          />
        </div>
        <div className="filter-control">
          <label htmlFor="lead-status">Status</label>
          <select
            id="lead-status"
            onChange={(event) => setStatusFilter(event.target.value)}
            value={statusFilter}
          >
            <option value="all">All statuses</option>
            {leadStatuses.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-control">
          <label htmlFor="lead-source">Source</label>
          <input
            id="lead-source"
            onChange={(event) => setSourceFilter(event.target.value)}
            placeholder="All sources"
            type="search"
            value={sourceFilter}
          />
        </div>
        <div className="filter-control">
          <label htmlFor="lead-tags">Tags</label>
          <select
            id="lead-tags"
            onChange={(event) => setTagFilter(event.target.value)}
            value={tagFilter}
          >
            <option value="all">All tags</option>
            {tags.map((tag) => (
              <option key={tag._id} value={tag._id}>
                {tag.name}
              </option>
            ))}
          </select>
        </div>
        {canManageAssignments ? (
          <div className="filter-control">
            <label htmlFor="lead-agent">Assigned agent</label>
            <select
              id="lead-agent"
              onChange={(event) => setAssignedFilter(event.target.value)}
              value={assignedFilter}
            >
              <option value="all">All agents</option>
              <option value="unassigned">Unassigned</option>
              {agents.map((agent) => (
                <option key={agent._id} value={agent._id}>
                  {agent.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="filter-control">
          <label htmlFor="lead-date">Created after</label>
          <input
            id="lead-date"
            onChange={(event) => setCreatedAfter(event.target.value)}
            type="date"
            value={createdAfter}
          />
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
              {visibleLeads.length === 0 ? (
                <tr>
                  <td className="table-empty" colSpan={9}>
                    {isLoading
                      ? "Loading leads..."
                      : error
                        ? "Leads could not be loaded."
                        : leads.length === 0
                          ? "No leads were found."
                          : "No leads match the selected filters."}
                  </td>
                </tr>
              ) : (
                visibleLeads.map((lead) => (
                  <tr key={lead._id}>
                    <td>{lead.name}</td>
                    <td>{lead.email || "Not provided"}</td>
                    <td>{lead.phone || "Not provided"}</td>
                    <td>{lead.source || "Not provided"}</td>
                    <td>
                      <select
                        aria-label={`Status for ${lead.name}`}
                        disabled={isLoading}
                        onChange={(event) => {
                          const status = event.target.value;
                          if (isLeadStatus(status)) {
                            void handleStatusChange(lead, status);
                          }
                        }}
                        value={lead.status}
                      >
                        {leadStatuses.map((status) => (
                          <option key={status.value} value={status.value}>
                            {status.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      {lead.tags
                        .map(
                          (tagValue) =>
                            tags.find((tag) => tag._id === tagValue)?.name ??
                            tagValue,
                        )
                        .join(", ") || "—"}
                    </td>
                    <td>
                      {canManageAssignments ? (
                        <select
                          aria-label={`Assign ${lead.name}`}
                          disabled={isLoading || agents.length === 0}
                          onChange={(event) =>
                            void handleAssignmentChange(lead, event.target.value)
                          }
                          value={lead.assignedTo ?? ""}
                        >
                          <option value="">
                            {lead.assignedTo
                              ? "Select an agent"
                              : "Unassigned"}
                          </option>
                          {lead.assignedTo &&
                          !agents.some(
                            (agent) => agent._id === lead.assignedTo,
                          ) ? (
                            <option value={lead.assignedTo}>
                              {lead.assignedTo}
                            </option>
                          ) : null}
                          {agents.map((agent) => (
                            <option key={agent._id} value={agent._id}>
                              {agent.name}
                            </option>
                          ))}
                        </select>
                      ) : lead.assignedTo ? (
                        lead.assignedTo === user.id
                          ? user.name
                          : agents.find(
                              (agent) => agent._id === lead.assignedTo,
                            )?.name ?? lead.assignedTo
                      ) : (
                        "Unassigned"
                      )}
                    </td>
                    <td>{formatDate(lead.createdAt)}</td>
                    <td>
                      {canManageLeads ? (
                        <div className="table-actions">
                          <button
                            className="text-button"
                            disabled={isLoading}
                            onClick={() => setEditingLead(lead)}
                            type="button"
                          >
                            Edit
                          </button>
                          <button
                            className="text-button text-button-danger"
                            disabled={isLoading}
                            onClick={() => void handleDeleteLead(lead)}
                            type="button"
                          >
                            Delete
                          </button>
                        </div>
                      ) : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>{visibleLeads.length} of {leads.length} leads shown</span>
          <span>Lead data returned by the workspace API</span>
        </div>
      </div>

      {isCreateOpen ? (
        <WorkspaceModal
          onClose={() => setIsCreateOpen(false)}
          title="Add Lead"
        >
          <form
            className="workspace-form"
            id="create-lead-form"
            onSubmit={handleCreateLead}
          >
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
                <select
                  defaultValue="NEW"
                  id="lead-status-new"
                  name="status"
                >
                  {leadStatuses.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="workspace-form-field">
                <label htmlFor="lead-tags-new">Tags</label>
                <TagPicker
                  formId="create-lead-form"
                  id="lead-tags-new"
                  tags={tags}
                />
              </div>
            </div>
            <div className="workspace-form-actions">
              <button
                className="button-secondary"
                onClick={() => setIsCreateOpen(false)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="button-primary"
                disabled={isLoading}
                type="submit"
              >
                {isLoading ? "Saving..." : "Save Lead"}
              </button>
            </div>
          </form>
        </WorkspaceModal>
      ) : null}

      {editingLead ? (
        <WorkspaceModal
          onClose={() => setEditingLead(null)}
          title={`Edit ${editingLead.name}`}
        >
          <form
            className="workspace-form"
            id="edit-lead-form"
            onSubmit={handleUpdateLead}
          >
            <div className="workspace-form-grid">
              <div className="workspace-form-field">
                <label htmlFor="edit-lead-name">Name</label>
                <input
                  defaultValue={editingLead.name}
                  id="edit-lead-name"
                  name="name"
                  required
                />
              </div>
              <div className="workspace-form-field">
                <label htmlFor="edit-lead-email">Email</label>
                <input
                  defaultValue={editingLead.email}
                  id="edit-lead-email"
                  name="email"
                  type="email"
                />
              </div>
              <div className="workspace-form-field">
                <label htmlFor="edit-lead-phone">Phone</label>
                <input
                  defaultValue={editingLead.phone}
                  id="edit-lead-phone"
                  name="phone"
                  type="tel"
                />
              </div>
              <div className="workspace-form-field">
                <label htmlFor="edit-lead-source">Source</label>
                <input
                  defaultValue={editingLead.source}
                  id="edit-lead-source"
                  name="source"
                />
              </div>
              <div className="workspace-form-field">
                <label htmlFor="edit-lead-status">Status</label>
                <select
                  defaultValue={editingLead.status}
                  id="edit-lead-status"
                  name="status"
                >
                  {leadStatuses.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="workspace-form-field">
                <label htmlFor="edit-lead-tags">Tags</label>
                <TagPicker
                  formId="edit-lead-form"
                  id="edit-lead-tags"
                  initialSelectedIds={tags
                    .filter(
                      (tag) =>
                        editingLead.tags.includes(tag._id) ||
                        editingLead.tags.includes(tag.name),
                    )
                    .map((tag) => tag._id)}
                  key={editingLead._id}
                  tags={tags}
                />
              </div>
            </div>
            <div className="workspace-form-actions">
              <button
                className="button-secondary"
                onClick={() => setEditingLead(null)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="button-primary"
                disabled={isLoading}
                type="submit"
              >
                {isLoading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </WorkspaceModal>
      ) : null}
    </section>
  );
}
