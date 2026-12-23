"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import WorkspaceModal from "@/component/workspace-modal";
import { type Lead, useLeads } from "@/context/LeadProvider";
import type { WorkspaceContainerProps } from "@/container/workspace-container/types";
import "./style.css";

const leadStatuses = [
  { value: "all", label: "All" },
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

export default function MyLeadsContainer({ user }: WorkspaceContainerProps) {
  const {
    addNote,
    deleteNote,
    error,
    getAllLeads,
    isLoading,
    success,
    updateNote,
  } = useLeads();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [activeStatus, setActiveStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("");
  const [createdAfter, setCreatedAfter] = useState("");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteFormVersion, setNoteFormVersion] = useState(0);

  useEffect(() => {
    let isMounted = true;

    void getAllLeads({ assignedTo: user.id }).then((result) => {
      if (isMounted && result) {
        setLeads(result);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [getAllLeads, user.id]);

  const visibleLeads = useMemo(() => {
    const query = search.trim().toLowerCase();

    return leads.filter((lead) => {
      const matchesSearch =
        !query ||
        `${lead.name} ${lead.email} ${lead.phone}`.toLowerCase().includes(query);
      const matchesStatus =
        activeStatus === "all" || lead.status === activeStatus;
      const matchesSource =
        !source || lead.source.toLowerCase().includes(source.trim().toLowerCase());
      const matchesCreatedAfter =
        !createdAfter || lead.createdAt.slice(0, 10) >= createdAfter;

      return (
        matchesSearch && matchesStatus && matchesSource && matchesCreatedAfter
      );
    });
  }, [activeStatus, createdAfter, leads, search, source]);

  async function handleSaveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedLead) {
      return;
    }

    const formData = new FormData(event.currentTarget);
    const message = String(formData.get("message") ?? "").trim();
    if (!message) {
      return;
    }

    if (editingNoteId) {
      const updated = await updateNote(
        selectedLead._id,
        editingNoteId,
        message,
      );
      if (updated) {
        setLeads((currentLeads) =>
          currentLeads.map((lead) =>
            lead._id === selectedLead._id
              ? {
                  ...lead,
                  notes: lead.notes.map((note) =>
                    note._id === editingNoteId
                      ? { ...note, message, updatedAt: new Date().toISOString() }
                      : note,
                  ),
                }
              : lead,
          ),
        );
        setSelectedLead((currentLead) =>
          currentLead?._id === selectedLead._id
            ? {
                ...currentLead,
                notes: currentLead.notes.map((note) =>
                  note._id === editingNoteId
                    ? { ...note, message, updatedAt: new Date().toISOString() }
                    : note,
                ),
              }
            : currentLead,
        );
        setEditingNoteId(null);
      }
      return;
    }

    const newNote = await addNote(selectedLead._id, message);
    if (newNote) {
      setLeads((currentLeads) =>
        currentLeads.map((lead) =>
          lead._id === selectedLead._id
            ? { ...lead, notes: [...lead.notes, newNote] }
            : lead,
        ),
      );
      setSelectedLead((currentLead) =>
        currentLead?._id === selectedLead._id
          ? { ...currentLead, notes: [...currentLead.notes, newNote] }
          : currentLead,
      );
      setNoteFormVersion((version) => version + 1);
    }
  }

  async function handleDeleteNote(noteId: string) {
    if (!selectedLead) {
      return;
    }
    if (!window.confirm("Delete this note?")) {
      return;
    }

    if (await deleteNote(selectedLead._id, noteId)) {
      setLeads((currentLeads) =>
        currentLeads.map((lead) =>
          lead._id === selectedLead._id
            ? {
                ...lead,
                notes: lead.notes.filter((note) => note._id !== noteId),
              }
            : lead,
        ),
      );
      setSelectedLead((currentLead) =>
        currentLead?._id === selectedLead._id
          ? {
              ...currentLead,
              notes: currentLead.notes.filter((note) => note._id !== noteId),
            }
          : currentLead,
      );
      if (editingNoteId === noteId) {
        setEditingNoteId(null);
      }
    }
  }

  const editingNote = selectedLead?.notes.find(
    (note) => note._id === editingNoteId,
  );

  return (
    <section className="workspace-page my-leads-container" aria-label="My leads">
      <div className="page-toolbar">
        <p className="page-description">
          View and follow up on leads assigned to your account.
        </p>
      </div>

      {success ? (
        <p className="inline-notice" role="status">{success}</p>
      ) : null}
      {error ? (
        <p className="inline-notice inline-notice-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="filter-panel">
        <div className="filter-control">
          <label htmlFor="my-lead-search">Search leads</label>
          <input
            id="my-lead-search"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, email or phone"
            type="search"
            value={search}
          />
        </div>
        <div className="filter-control">
          <label htmlFor="my-lead-source">Source</label>
          <input
            id="my-lead-source"
            onChange={(event) => setSource(event.target.value)}
            placeholder="All sources"
            type="search"
            value={source}
          />
        </div>
        <div className="filter-control">
          <label htmlFor="my-lead-date">Created after</label>
          <input
            id="my-lead-date"
            onChange={(event) => setCreatedAfter(event.target.value)}
            type="date"
            value={createdAfter}
          />
        </div>
      </div>

      <div className="status-tabs" aria-label="Filter leads by status">
        {leadStatuses.map((status) => (
          <button
            aria-pressed={activeStatus === status.value}
            className={
              activeStatus === status.value
                ? "status-tab status-tab-active"
                : "status-tab"
            }
            key={status.value}
            onClick={() => setActiveStatus(status.value)}
            type="button"
          >
            {status.label}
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
                <th>Created at</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleLeads.length === 0 ? (
                <tr>
                  <td className="table-empty" colSpan={7}>
                    {isLoading
                      ? "Loading assigned leads..."
                      : error
                        ? "Assigned leads could not be loaded."
                        : leads.length === 0
                          ? "No leads are assigned to your account."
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
                      {leadStatuses.find((status) => status.value === lead.status)
                        ?.label ?? lead.status}
                    </td>
                    <td>{formatDate(lead.createdAt)}</td>
                    <td>
                      <button
                        className="text-button"
                        disabled={isLoading}
                        onClick={() => setSelectedLead(lead)}
                        type="button"
                      >
                        Add note
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>{visibleLeads.length} of {leads.length} leads shown</span>
          <span>Only leads assigned to {user.name} are shown</span>
        </div>
      </div>

      {selectedLead ? (
        <WorkspaceModal
          onClose={() => {
            setEditingNoteId(null);
            setSelectedLead(null);
          }}
          title={`Notes for ${selectedLead.name}`}
        >
          <div className="my-leads-notes">
            {selectedLead.notes.length === 0 ? (
              <p className="my-leads-notes-empty">No notes yet.</p>
            ) : (
              selectedLead.notes.map((note) => (
                <article className="my-leads-note" key={note._id}>
                  <p>{note.message}</p>
                  <div className="my-leads-note-actions">
                    <time>{formatDate(note.createdAt)}</time>
                    {note.createdBy === user.id ? (
                      <>
                        <button
                          className="text-button"
                          disabled={isLoading}
                          onClick={() => setEditingNoteId(note._id)}
                          type="button"
                        >
                          Edit
                        </button>
                        <button
                          className="text-button text-button-danger"
                          disabled={isLoading}
                          onClick={() => void handleDeleteNote(note._id)}
                          type="button"
                        >
                          Delete
                        </button>
                      </>
                    ) : null}
                  </div>
                </article>
              ))
            )}
          </div>
          <form
            className="workspace-form"
            key={`${editingNoteId ?? "new-note"}-${noteFormVersion}`}
            onSubmit={handleSaveNote}
          >
            <div className="workspace-form-field">
              <label htmlFor="lead-note-message">
                {editingNote ? "Edit note" : "Add a note"}
              </label>
              <textarea
                autoFocus
                defaultValue={editingNote?.message ?? ""}
                id="lead-note-message"
                name="message"
                required
                rows={4}
              />
            </div>
            <div className="workspace-form-actions">
              <button
                className="button-secondary"
                onClick={() => {
                  if (editingNoteId) {
                    setEditingNoteId(null);
                  } else {
                    setSelectedLead(null);
                  }
                }}
                type="button"
              >
                {editingNoteId ? "Cancel Edit" : "Close"}
              </button>
              <button
                className="button-primary"
                disabled={isLoading}
                type="submit"
              >
                {isLoading
                  ? "Saving..."
                  : editingNote
                    ? "Save Changes"
                    : "Add Note"}
              </button>
            </div>
          </form>
        </WorkspaceModal>
      ) : null}
    </section>
  );
}
