"use client";

import { useState, type FormEvent } from "react";
import WorkspaceModal from "@/component/workspace-modal";
import type { UserRole } from "@/context/LoginProvider";
import type { WorkspaceContainerProps } from "@/container/workspace-container/types";
import "./style.css";

const roleLabels: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin",
  SUB_ADMIN: "Sub-Admin",
  SUPPORT_AGENT: "Support Agent",
};

export default function MyProfileContainer({
  user,
  onLogout,
}: WorkspaceContainerProps) {
  const [isPasswordOpen, setIsPasswordOpen] = useState(false);
  const [notice, setNotice] = useState("");

  function handlePasswordChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("newPassword") ?? "");
    const confirmation = String(formData.get("confirmPassword") ?? "");

    if (password !== confirmation) {
      setNotice("The new password and confirmation do not match.");
      return;
    }

    setNotice(
      "Password changes are not connected because the backend route has not been verified. No password was changed.",
    );
  }

  return (
    <section className="workspace-page my-profile-container" aria-label="My profile">
      <div className="page-toolbar">
        <p className="page-description">
          Review your account details and security settings.
        </p>
        <div className="page-actions">
          {/* <button
            className="button-secondary"
            onClick={() => {
              setNotice("");
              setIsPasswordOpen(true);
            }}
            type="button"
          >
            Change Password
          </button> */}
          <button className="button-danger" onClick={onLogout} type="button">
            Logout
          </button>
        </div>
      </div>

      {notice && !isPasswordOpen ? (
        <p className="inline-notice" role="status">{notice}</p>
      ) : null}

      <div className="profile-layout">
        <section className="profile-card">
          <h2>Profile information</h2>
          <dl className="profile-fields">
            <div className="profile-field">
              <span>Name</span>
              <strong>{user.name}</strong>
            </div>
            <div className="profile-field">
              <span>Email</span>
              <strong>{user.email}</strong>
            </div>
            <div className="profile-field">
              <span>Phone</span>
              <strong>{user.number || "Not provided"}</strong>
            </div>
            <div className="profile-field">
              <span>Role</span>
              <strong>{roleLabels[user.role]}</strong>
            </div>
          </dl>
        </section>
        <section className="profile-card">
          <h2>Account security</h2>
          <p className="page-description">
            Keep your account credentials current. Password updates will be
            available when the backend endpoint is connected.
          </p>
        </section>
      </div>

      {isPasswordOpen ? (
        <WorkspaceModal
          onClose={() => setIsPasswordOpen(false)}
          title="Change password"
        >
          <form className="workspace-form" onSubmit={handlePasswordChange}>
            <div className="workspace-form-field">
              <label htmlFor="current-password">Current password</label>
              <input
                autoComplete="current-password"
                id="current-password"
                name="currentPassword"
                required
                type="password"
              />
            </div>
            <div className="workspace-form-field">
              <label htmlFor="new-password">New password</label>
              <input
                autoComplete="new-password"
                id="new-password"
                minLength={8}
                name="newPassword"
                required
                type="password"
              />
            </div>
            <div className="workspace-form-field">
              <label htmlFor="confirm-password">Confirm new password</label>
              <input
                autoComplete="new-password"
                id="confirm-password"
                minLength={8}
                name="confirmPassword"
                required
                type="password"
              />
            </div>
            {notice ? (
              <p className="inline-notice" role="status">{notice}</p>
            ) : null}
            <div className="workspace-form-actions">
              <button
                className="button-secondary"
                onClick={() => setIsPasswordOpen(false)}
                type="button"
              >
                Cancel
              </button>
              <button className="button-primary" type="submit">
                Update Password
              </button>
            </div>
          </form>
        </WorkspaceModal>
      ) : null}
    </section>
  );
}
