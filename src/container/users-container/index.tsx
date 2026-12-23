"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import WorkspaceModal from "@/component/workspace-modal";
import {
  type CreatedUser,
  type UserRole,
  useUsers,
} from "@/context/UserProvider";
import type { WorkspaceContainerProps } from "@/container/workspace-container/types";
import "./style.css";

const userRoles: UserRole[] = ["SUPER_ADMIN", "SUB_ADMIN", "SUPPORT_AGENT"];

const roleLabels: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin",
  SUB_ADMIN: "Sub-Admin",
  SUPPORT_AGENT: "Support Agent",
};

function formatDate(value?: string) {
  if (!value) {
    return "Not provided";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not provided"
    : new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date);
}

export default function UsersContainer({ user }: WorkspaceContainerProps) {
  const {
    createUser,
    deleteUser,
    error,
    getAllUsers,
    getUserById,
    isLoading,
    successMessage,
    updateUser,
    users,
  } = useUsers();
  const [hasLoadedUsers, setHasLoadedUsers] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<CreatedUser | null>(null);
  const [editingUser, setEditingUser] = useState<CreatedUser | null>(null);
  const [submitError, setSubmitError] = useState("");
  const canManageUsers = user.role === "SUPER_ADMIN";

  useEffect(() => {
    if (!canManageUsers) {
      setHasLoadedUsers(true);
      return;
    }

    let isMounted = true;

    void getAllUsers(1, 100).finally(() => {
      if (isMounted) {
        setHasLoadedUsers(true);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [canManageUsers, getAllUsers]);

  const visibleUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return users.filter((item) => {
      const matchesSearch =
        !query ||
        `${item.name} ${item.email} ${item.number}`.toLowerCase().includes(query);
      const matchesRole = roleFilter === "all" || item.role === roleFilter;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && item.isActive === true) ||
        (statusFilter === "inactive" && item.isActive === false);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, roleFilter, search, statusFilter]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");
    const formData = new FormData(event.currentTarget);
    const selectedRole = userRoles.find(
      (role) => role === formData.get("role"),
    );

    if (!selectedRole) {
      setSubmitError("Choose a valid user role.");
      return;
    }

    try {
      await createUser({
        name: String(formData.get("name") ?? "").trim(),
        email: String(formData.get("email") ?? "").trim(),
        number: String(formData.get("number") ?? "").trim(),
        password: String(formData.get("password") ?? ""),
        role: selectedRole,
      });

      setIsCreateOpen(false);
    } catch (error: unknown) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to create user.",
      );
    }
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingUser) {
      return;
    }

    const userId = editingUser.id ?? editingUser._id;
    if (!userId) {
      setSubmitError("This user does not have a valid ID.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    const selectedRole = userRoles.find(
      (role) => role === formData.get("role"),
    );

    if (!selectedRole) {
      setSubmitError("Choose a valid user role.");
      return;
    }

    const password = String(formData.get("password") ?? "");

    try {
      await updateUser(userId, {
        name: String(formData.get("name") ?? "").trim(),
        email: String(formData.get("email") ?? "").trim(),
        number: String(formData.get("number") ?? "").trim(),
        role: selectedRole,
        isActive: formData.get("isActive") === "on",
        ...(password ? { password } : {}),
      });
      setEditingUser(null);
      setSubmitError("");
    } catch (error: unknown) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to update user.",
      );
    }
  }

  async function handleDelete(item: CreatedUser) {
    const userId = item.id ?? item._id;
    if (!userId) {
      setSubmitError("This user does not have a valid ID.");
      return;
    }
    if (userId === user.id) {
      setSubmitError("You cannot delete the account you are currently using.");
      return;
    }
    if (!window.confirm(`Delete the user "${item.name}"?`)) {
      return;
    }

    try {
      await deleteUser(userId);
      setSubmitError("");
    } catch (error: unknown) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to delete user.",
      );
    }
  }

  async function handleView(item: CreatedUser) {
    const userId = item.id ?? item._id;
    if (!userId) {
      setSubmitError("This user does not have a valid ID.");
      return;
    }

    try {
      setSelectedUser(await getUserById(userId));
      setSubmitError("");
    } catch {
      setSelectedUser(null);
    }
  }

  if (!canManageUsers) {
    return (
      <section className="workspace-page users-container" aria-label="User management">
        <p className="inline-notice inline-notice-error" role="alert">
          You do not have permission to manage users.
        </p>
      </section>
    );
  }

  return (
    <section
      className="workspace-page users-container"
      aria-label={`User management for ${user.name}`}
    >
      <div className="page-toolbar">
        <div>
          <p className="page-description">
            Manage the users in your organization. The directory is loaded from
            your workspace.
          </p>
        </div>
        <div className="page-actions">
          {canManageUsers ? (
            <button
              className="button-primary"
              disabled={isLoading}
              onClick={() => {
                setSubmitError("");
                setIsCreateOpen(true);
              }}
              type="button"
            >
              + Add User
            </button>
          ) : null}
        </div>
      </div>

      {successMessage ? (
        <p className="inline-notice" role="status">{successMessage}</p>
      ) : null}
      {error && !submitError ? (
        <p className="inline-notice inline-notice-error" role="alert">
          {error}
        </p>
      ) : null}
      {submitError && !isCreateOpen && !editingUser ? (
        <p className="inline-notice inline-notice-error" role="alert">
          {submitError}
        </p>
      ) : null}

      <div className="filter-panel">
        <div className="filter-control">
          <label htmlFor="user-search">Search users</label>
          <input
            id="user-search"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, email or number"
            type="search"
            value={search}
          />
        </div>
        <div className="filter-control">
          <label htmlFor="user-role-filter">Role</label>
          <select
            id="user-role-filter"
            onChange={(event) => setRoleFilter(event.target.value)}
            value={roleFilter}
          >
            <option value="all">All roles</option>
            {userRoles.map((role) => (
              <option key={role} value={role}>
                {roleLabels[role]}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-control">
          <label htmlFor="user-status-filter">Account status</label>
          <select
            id="user-status-filter"
            onChange={(event) => setStatusFilter(event.target.value)}
            value={statusFilter}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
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
                <th>Role</th>
                <th>Status</th>
                <th>Created at</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleUsers.length === 0 ? (
                <tr>
                  <td className="table-empty" colSpan={7}>
                    {!hasLoadedUsers || isLoading
                      ? "Loading users..."
                      : error
                        ? "Unable to load users. Please retry."
                        : users.length === 0
                          ? "No users were found."
                          : "No users match the selected filters."}
                  </td>
                </tr>
              ) : (
                visibleUsers.map((item) => (
                  <tr key={item.id ?? item._id ?? item.email}>
                    <td>{item.name}</td>
                    <td>{item.email}</td>
                    <td>{item.number}</td>
                    <td>{roleLabels[item.role]}</td>
                    <td>
                      {item.isActive === undefined
                        ? "Not provided"
                        : item.isActive
                          ? "Active"
                          : "Inactive"}
                    </td>
                    <td>{formatDate(item.createdAt)}</td>
                    <td>
                      <div className="table-actions">
                        <button
                          className="text-button"
                          disabled={isLoading}
                          onClick={() => void handleView(item)}
                          type="button"
                        >
                          View
                        </button>
                        <button
                          className="text-button"
                          disabled={isLoading}
                          onClick={() => {
                            setSubmitError("");
                            setEditingUser(item);
                          }}
                          type="button"
                        >
                          Edit
                        </button>
                        <button
                          className="text-button text-button-danger"
                          disabled={isLoading || (item.id ?? item._id) === user.id}
                          onClick={() => void handleDelete(item)}
                          type="button"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>
            {visibleUsers.length} of {users.length} users shown
          </span>
          <span>All pages are loaded from the server</span>
        </div>
      </div>

      {isCreateOpen ? (
        <WorkspaceModal
          onClose={() => setIsCreateOpen(false)}
          title="Create New User"
        >
          <form className="workspace-form" onSubmit={handleCreate}>
            <div className="workspace-form-grid">
              <div className="workspace-form-field workspace-form-field-full">
                <label htmlFor="new-user-name">Full name</label>
                <input
                  autoComplete="name"
                  id="new-user-name"
                  name="name"
                  required
                />
              </div>
              <div className="workspace-form-field">
                <label htmlFor="new-user-email">Email address</label>
                <input
                  autoComplete="email"
                  id="new-user-email"
                  name="email"
                  required
                  type="email"
                />
              </div>
              <div className="workspace-form-field">
                <label htmlFor="new-user-number">Phone number</label>
                <input
                  autoComplete="tel"
                  id="new-user-number"
                  name="number"
                  required
                  type="tel"
                />
              </div>
              <div className="workspace-form-field">
                <label htmlFor="new-user-password">Password</label>
                <input
                  autoComplete="new-password"
                  id="new-user-password"
                  minLength={8}
                  name="password"
                  required
                  type="password"
                />
              </div>
              <div className="workspace-form-field">
                <label htmlFor="new-user-role">Role</label>
                <select
                  defaultValue="SUPPORT_AGENT"
                  id="new-user-role"
                  name="role"
                >
                  {userRoles.map((role) => (
                    <option key={role} value={role}>
                      {roleLabels[role]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {submitError ? (
              <p className="inline-notice inline-notice-error" role="alert">
                {submitError}
              </p>
            ) : null}
            <div className="workspace-form-actions">
              <button
                className="button-secondary"
                onClick={() => setIsCreateOpen(false)}
                type="button"
              >
                Cancel
              </button>
              <button className="button-primary" disabled={isLoading} type="submit">
                {isLoading ? "Creating..." : "Create User"}
              </button>
            </div>
          </form>
        </WorkspaceModal>
      ) : null}

      {editingUser ? (
        <WorkspaceModal
          onClose={() => setEditingUser(null)}
          title={`Edit ${editingUser.name}`}
        >
          <form className="workspace-form" onSubmit={handleUpdate}>
            <div className="workspace-form-grid">
              <div className="workspace-form-field">
                <label htmlFor="edit-user-name">Full name</label>
                <input
                  autoComplete="name"
                  defaultValue={editingUser.name}
                  id="edit-user-name"
                  name="name"
                  required
                />
              </div>
              <div className="workspace-form-field">
                <label htmlFor="edit-user-email">Email address</label>
                <input
                  autoComplete="email"
                  defaultValue={editingUser.email}
                  id="edit-user-email"
                  name="email"
                  required
                  type="email"
                />
              </div>
              <div className="workspace-form-field">
                <label htmlFor="edit-user-number">Phone number</label>
                <input
                  autoComplete="tel"
                  defaultValue={editingUser.number}
                  id="edit-user-number"
                  name="number"
                  required
                  type="tel"
                />
              </div>
              <div className="workspace-form-field">
                <label htmlFor="edit-user-role">Role</label>
                <select
                  defaultValue={editingUser.role}
                  id="edit-user-role"
                  name="role"
                >
                  {userRoles.map((role) => (
                    <option key={role} value={role}>
                      {roleLabels[role]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="workspace-form-field">
                <label htmlFor="edit-user-password">
                  New password (leave blank to keep current)
                </label>
                <input
                  autoComplete="new-password"
                  id="edit-user-password"
                  minLength={8}
                  name="password"
                  type="password"
                />
              </div>
              <label className="workspace-form-field">
                <span>Account status</span>
                <span className="user-status-option">
                  <input
                    defaultChecked={editingUser.isActive ?? true}
                    name="isActive"
                    type="checkbox"
                  />
                  Active
                </span>
              </label>
            </div>
            {submitError ? (
              <p className="inline-notice inline-notice-error" role="alert">
                {submitError}
              </p>
            ) : null}
            <div className="workspace-form-actions">
              <button
                className="button-secondary"
                onClick={() => setEditingUser(null)}
                type="button"
              >
                Cancel
              </button>
              <button className="button-primary" disabled={isLoading} type="submit">
                {isLoading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </WorkspaceModal>
      ) : null}

      {selectedUser ? (
        <WorkspaceModal
          onClose={() => setSelectedUser(null)}
          title="User details"
        >
          <dl className="detail-list">
            <div><dt>Name</dt><dd>{selectedUser.name}</dd></div>
            <div><dt>Email</dt><dd>{selectedUser.email}</dd></div>
            <div><dt>Phone</dt><dd>{selectedUser.number}</dd></div>
            <div><dt>Role</dt><dd>{roleLabels[selectedUser.role]}</dd></div>
            <div><dt>Created at</dt><dd>{formatDate(selectedUser.createdAt)}</dd></div>
          </dl>
        </WorkspaceModal>
      ) : null}
    </section>
  );
}
