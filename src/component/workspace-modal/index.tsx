"use client";

import { useId, type ReactNode } from "react";
import "./style.css";

type WorkspaceModalProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

export default function WorkspaceModal({
  title,
  onClose,
  children,
}: WorkspaceModalProps) {
  const titleId = useId();

  return (
    <div className="workspace-modal-backdrop">
      <section
        aria-labelledby={titleId}
        aria-modal="true"
        className="workspace-modal"
        role="dialog"
      >
        <header className="workspace-modal-header">
          <h2 id={titleId}>{title}</h2>
          <button
            aria-label="Close dialog"
            className="icon-button"
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
