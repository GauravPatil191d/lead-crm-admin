"use client";

import { useEffect, useState } from "react";
import type { AuthUser } from "@/context/LoginProvider";
import "./style.css";

interface WorkspaceHeaderProps {
  title: string;
  user: AuthUser;
}

function getGreeting(date: Date) {
  const hour = date.getHours();

  if (hour < 12) {
    return "Good morning";
  }
  if (hour < 18) {
    return "Good afternoon";
  }
  return "Good evening";
}

export default function WorkspaceHeader({
  title,
  user,
}: WorkspaceHeaderProps) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const updateTime = () => setNow(new Date());
    updateTime();
    const timerId = window.setInterval(updateTime, 1000);

    return () => window.clearInterval(timerId);
  }, []);

  const firstName = user.name.trim().split(/\s+/)[0] || user.name;

  return (
    <header className="workspace-header">
      <div className="workspace-header-copy">
        <p className="workspace-greeting">
          {now ? getGreeting(now) : "Welcome"}, {firstName}
        </p>
        <h1>{title}</h1>
      </div>
      <div className="workspace-header-meta">
        <span className="workspace-role">{title}</span>
        <time
          className="workspace-clock"
          dateTime={now?.toISOString()}
        >
          {now
            ? new Intl.DateTimeFormat(undefined, {
                hour: "numeric",
                minute: "2-digit",
                second: "2-digit",
              }).format(now)
            : "--:--:--"}
        </time>
        <span className="workspace-date">
          {now
            ? new Intl.DateTimeFormat(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
              }).format(now)
            : " "}
        </span>
      </div>
    </header>
  );
}
