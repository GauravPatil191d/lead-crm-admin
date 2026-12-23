"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import WorkspaceModal from "@/component/workspace-modal";
import { useLeads, type LeadTag } from "@/context/LeadProvider";
import type { WorkspaceContainerProps } from "@/container/workspace-container/types";
import "./style.css";

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not provided"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

export default function TagsContainer({ user }: WorkspaceContainerProps) {
  const {
    createTag,
    deleteTag,
    error,
    getTags,
    isLoading,
    success,
    updateTag,
  } = useLeads();
  const [tags, setTags] = useState<LeadTag[]>([]);
  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<LeadTag | null>(null);
  const [formError, setFormError] = useState("");
  const canManageTags =
    user.role === "SUPER_ADMIN" || user.role === "SUB_ADMIN";

  useEffect(() => {
    void getTags().then((result) => {
      if (result) {
        setTags(result);
      }
    });
  }, [getTags]);

  const visibleTags = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tags.filter((tag) => tag.name.toLowerCase().includes(query));
  }, [search, tags]);

  async function handleCreateTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();

    if (!name) {
      setFormError("Enter a tag name.");
      return;
    }

    setFormError("");
    const createdTag = await createTag(name);
    if (createdTag) {
      setTags((currentTags) => [
        createdTag,
        ...currentTags.filter((tag) => tag._id !== createdTag._id),
      ]);
      setIsCreateOpen(false);
    }
  }

  async function handleDeleteTag(tag: LeadTag) {
    if (!window.confirm(`Delete the "${tag.name}" tag?`)) {
      return;
    }

    if (await deleteTag(tag._id)) {
      setTags((currentTags) =>
        currentTags.filter((currentTag) => currentTag._id !== tag._id),
      );
    }
  }

  async function handleUpdateTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingTag) {
      return;
    }

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();

    if (!name) {
      setFormError("Enter a tag name.");
      return;
    }

    setFormError("");
    if (await updateTag(editingTag._id, name)) {
      setTags((currentTags) =>
        currentTags.map((tag) =>
          tag._id === editingTag._id ? { ...tag, name } : tag,
        ),
      );
      setEditingTag(null);
    }
  }

  return (
    <section className="workspace-page tags-container" aria-label="Tag management">
      <div className="page-toolbar">
        <p className="page-description">
          Create and manage reusable tags for lead organization.
        </p>
        {canManageTags ? (
          <div className="page-actions">
            <button
              className="button-primary"
              disabled={isLoading}
              onClick={() => {
                setFormError("");
                setIsCreateOpen(true);
              }}
              type="button"
            >
              + Create Tag
            </button>
          </div>
        ) : null}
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
              {visibleTags.length === 0 ? (
                <tr>
                  <td className="table-empty" colSpan={3}>
                    {isLoading
                      ? "Loading tags..."
                      : error
                        ? "Tags could not be loaded."
                        : tags.length === 0
                          ? "No tags were found."
                          : "No tags match this search."}
                  </td>
                </tr>
              ) : (
                visibleTags.map((tag) => (
                  <tr key={tag._id}>
                    <td>{tag.name}</td>
                    <td>{formatDate(tag.createdAt)}</td>
                    <td>
                      {canManageTags ? (
                        <div className="table-actions">
                          <button
                            className="text-button"
                            disabled={isLoading}
                            onClick={() => {
                              setFormError("");
                              setEditingTag(tag);
                            }}
                            type="button"
                          >
                            Edit
                          </button>
                          <button
                            className="text-button text-button-danger"
                            disabled={isLoading}
                            onClick={() => void handleDeleteTag(tag)}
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
          <span>{visibleTags.length} of {tags.length} tags shown</span>
          <span>Tags are shared with lead management</span>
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
            {formError ? (
              <p className="inline-notice inline-notice-error" role="alert">
                {formError}
              </p>
            ) : null}

            {editingTag ? (
              <WorkspaceModal
                onClose={() => setEditingTag(null)}
                title="Rename Tag"
              >
                <form className="workspace-form" onSubmit={handleUpdateTag}>
                  <div className="workspace-form-field">
                    <label htmlFor="edit-tag-name">Tag name</label>
                    <input
                      autoFocus
                      defaultValue={editingTag.name}
                      id="edit-tag-name"
                      name="name"
                      required
                    />
                  </div>
                  {formError ? (
                    <p className="inline-notice inline-notice-error" role="alert">
                      {formError}
                    </p>
                  ) : null}
                  <div className="workspace-form-actions">
                    <button
                      className="button-secondary"
                      onClick={() => setEditingTag(null)}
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
                {isLoading ? "Saving..." : "Save Tag"}
              </button>
            </div>
          </form>
        </WorkspaceModal>
      ) : null}
    </section>
  );
}
