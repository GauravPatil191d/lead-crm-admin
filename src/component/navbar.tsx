import type { AuthUser, UserRole } from "@/context/LoginProvider";
import Link from "next/link";
import "./navbar.css";

type NavigationItem = {
  key: WorkspaceMenuKey;
  label: string;
};

export type WorkspaceMenuKey =
  | "dashboard"
  | "users"
  | "leads"
  | "tags"
  | "audit-logs"
  | "my-leads"
  | "profile";

type BrandNavbarProps = {
  variant?: "brand";
};

type RoleNavbarProps = {
  variant: "role";
  user: AuthUser;
  activeItem: WorkspaceMenuKey;
  onNavigate: (item: WorkspaceMenuKey) => void;
  onLogout: () => void;
};

type NavbarProps = BrandNavbarProps | RoleNavbarProps;

const navigationByRole: Record<UserRole, NavigationItem[]> = {
  SUPER_ADMIN: [
    { key: "dashboard", label: "Dashboard" },
    { key: "users", label: "Users" },
    { key: "leads", label: "Leads" },
    { key: "tags", label: "Tags" },
    { key: "audit-logs", label: "Audit Logs" },
    { key: "profile", label: "My Profile" },
  ],
  SUB_ADMIN: [
    { key: "dashboard", label: "Dashboard" },
    { key: "leads", label: "Leads" },
    { key: "tags", label: "Tags" },
    { key: "profile", label: "My Profile" },
  ],
  SUPPORT_AGENT: [
    { key: "dashboard", label: "Dashboard" },
    { key: "my-leads", label: "My Leads" },
    { key: "profile", label: "My Profile" },
  ],
};

const roleLabels: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin",
  SUB_ADMIN: "Sub-Admin",
  SUPPORT_AGENT: "Support Agent",
};

export default function Navbar(props: NavbarProps) {
  if (props.variant === "role") {
    const sections = navigationByRole[props.user.role];
    const initials = props.user.name
      .split(" ")
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

    return (
      <aside className="app-sidebar">
        <Link
          className="app-brand"
          href="/dashboard"
          onClick={(event) => {
            event.preventDefault();
            props.onNavigate("dashboard");
          }}
        >
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path
                d="M7 23.5V8.5h5.2l7.6 9.2V8.5H25v15h-5.1l-7.7-9.2v9.2H7Z"
                fill="currentColor"
              />
              <circle cx="25" cy="24" r="2" fill="#9BC3D8" />
            </svg>
          </span>
          <span className="brand-name">
            ITR <span>Lead Management</span>
          </span>
        </Link>

        <nav
          className="role-navigation"
          aria-label={`${roleLabels[props.user.role]} navigation`}
        >
          <p className="sidebar-role-label">{roleLabels[props.user.role]}</p>
          <ul className="role-menu">
            {sections.map((item) => (
              <li key={item.key}>
                <button
                  aria-current={
                    props.activeItem === item.key ? "page" : undefined
                  }
                  className={
                    props.activeItem === item.key
                      ? "nav-item nav-item-active"
                      : "nav-item"
                  }
                  onClick={() => props.onNavigate(item.key)}
                  type="button"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <footer className="sidebar-account">
          <div className="user-summary">
            <span className="user-avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="user-details">
              <strong>{props.user.name}</strong>
              <span>{roleLabels[props.user.role]}</span>
            </span>
          </div>
          <button className="logout-button" onClick={props.onLogout} type="button">
            Logout
          </button>
        </footer>
      </aside>
    );
  }

  return (
    <nav className="login-navbar" aria-label="Main navigation">
      <Link className="brand-group" href="/login" aria-label="ITR Lead Management home">
        <span className="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none">
            <path
              d="M7 23.5V8.5h5.2l7.6 9.2V8.5H25v15h-5.1l-7.7-9.2v9.2H7Z"
              fill="currentColor"
            />
            <circle cx="25" cy="24" r="2" fill="#9BC3D8" />
          </svg>
        </span>
        <span className="brand-name">
          ITR <span>Lead Management</span>
        </span>
      </Link>
      <div className="workspace-label">
        <span className="workspace-indicator" aria-hidden="true" />
        Private workspace
      </div>
    </nav>
  );
}
