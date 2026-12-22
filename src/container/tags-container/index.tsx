"use client";

import { useState, type FormEvent } from "react";
import WorkspaceModal from "@/component/workspace-modal";
import type { WorkspaceContainerProps } from "@/container/workspace-container/types";

export default function TagsContainer(_: WorkspaceContainerProps) {
  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [modalNotice, setModalNotice] = useState("");

  function handleCreateTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setModalNotice(
      "Tag management is not connected because the backend routes have not been verified. No data was sent.",
    );
  }

  return (
    <section className="workspace-page" aria-label="Tag management">
      <div className="page-toolbar">
        <p className="page-description">
          Create and manage reusable tags for lead organization.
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
            + Create Tag
          </button>
        </div>
      </div>

      {notice ? <p className="inline-notice" role="status">{notice}</p> : null}

      <div className="filter-panel">
        <div className="filter-control">
          <label htmlFor="tag-search">Search tags</label>
          <input
            id="tag-search"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by tag name"
            type="search"
            value={search}
          />
        </div>
      </div>

      <div className="table-panel">
        <div className="table-scroll">
          <table className="workspace-table">
            <thead>
              <tr>
                <th>Tag name</th>
                <th>Created at</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="table-empty" colSpan={3}>
                  {search
                    ? "No tags match this search."
                    : "No tags are loaded. Connect the tag-list endpoint to show records."}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>0 tags shown</span>
          <span>Edit and delete need verified tag endpoints</span>
        </div>
      </div>

      {isCreateOpen ? (
        <WorkspaceModal
          onClose={() => setIsCreateOpen(false)}
          title="Create Tag"
        >
          <form className="workspace-form" onSubmit={handleCreateTag}>
            <div className="workspace-form-field">
              <label htmlFor="tag-name">Tag name</label>
              <input autoFocus id="tag-name" name="name" required />
            </div>
            <p className="inline-notice">
              Tag creation is not connected yet. Submitting will not save this
              tag.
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
                Save Tag
              </button>
            </div>
          </form>
        </WorkspaceModal>
      ) : null}
    </section>
  );
}
