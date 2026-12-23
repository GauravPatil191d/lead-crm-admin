"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Header from "@/component/header";
import Navbar from "@/component/navbar";
import { useAuth } from "@/context/LoginProvider";
import { getWorkspacePath } from "@/lib/workspace-routes";
import "./style.css";

export default function LoginContainer() {
  const router = useRouter();
  const { isAuthenticated, isLoading, login, user } = useAuth();
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated && user) {
      router.replace(getWorkspacePath(user.role, "dashboard"));
    }
  }, [isAuthenticated, router, user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const rememberMe = formData.get("remember") === "on";

    try {
      const authenticatedUser = await login(email, password, rememberMe);
      router.replace(getWorkspacePath(authenticatedUser.role, "dashboard"));
    } catch (error: unknown) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Unable to login. Please try again.",
      );
    }
  }

  return (
    <div className="login-page">
      <Navbar />
      <main className="login-content">
        <section className="login-story" aria-labelledby="story-title">
          <Header />
          <div
            className="pipeline-card"
            role="group"
            aria-label="Lead management workflow"
          >
            <div className="pipeline-heading">
              <span>YOUR PIPELINE</span>
              <span className="pipeline-period">A clearer way forward</span>
            </div>
            <ol className="pipeline-steps">
              <li>
                <span className="pipeline-number">01</span>
                <span className="pipeline-step-copy">
                  <strong>Capture</strong>
                  <span>Bring every enquiry together</span>
                </span>
                <span className="pipeline-dot pipeline-dot-complete" />
              </li>
              <li>
                <span className="pipeline-number">02</span>
                <span className="pipeline-step-copy">
                  <strong>Qualify</strong>
                  <span>Know what deserves attention</span>
                </span>
                <span className="pipeline-dot pipeline-dot-current" />
              </li>
              <li>
                <span className="pipeline-number">03</span>
                <span className="pipeline-step-copy">
                  <strong>Grow</strong>
                  <span>Move good conversations forward</span>
                </span>
                <span className="pipeline-dot" />
              </li>
            </ol>
          </div>
          <p className="story-footer">Clarity for your team. Confidence for every lead.</p>
        </section>

        <section className="login-panel" aria-labelledby="login-title">
          <div className="login-card">
            <p className="form-eyebrow">WELCOME BACK</p>
            <h2 id="login-title">Sign in to your account</h2>
            <p className="form-description">
              Enter your work email and password to continue.
            </p>

            <form className="login-form" onSubmit={handleSubmit}>
              <div className="form-field">
                <label htmlFor="email">Work email</label>
                <input
                  autoComplete="email"
                  id="email"
                  name="email"
                  placeholder="name@company.com"
                  required
                  type="email"
                />
              </div>
              <div className="form-field">
                <label htmlFor="password">Password</label>
                <input
                  autoComplete="current-password"
                  id="password"
                  name="password"
                  placeholder="Enter your password"
                  required
                  type="password"
                />
              </div>
              <div className="form-options">
                <label className="remember-option" htmlFor="remember">
                  <input id="remember" name="remember" type="checkbox" />
                  <span>Remember me</span>
                </label>
                <span className="access-note">Need access? Contact your administrator.</span>
              </div>
              <button
                className="sign-in-button"
                disabled={isLoading}
                type="submit"
              >
                {isLoading ? "Signing in..." : "Sign in"}
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path
                    d="M4.5 10h11m0 0-4.5-4.5M15.5 10 11 14.5"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.6"
                  />
                </svg>
              </button>
              {submitError ? (
                <p className="form-message" role="status">
                  {submitError}
                </p>
              ) : null}
            </form>

            <p className="login-security">
              <svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path
                  d="M9 2.25 14.25 4v4.1c0 3.2-2.15 6.1-5.25 7.65-3.1-1.55-5.25-4.45-5.25-7.65V4L9 2.25Z"
                  stroke="currentColor"
                  strokeLinejoin="round"
                  strokeWidth="1.4"
                />
                <path
                  d="m6.8 8.8 1.45 1.45L11.4 7.1"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.4"
                />
              </svg>
              Your workspace is protected
            </p>
          </div>
          <footer className="login-footer">
            <span>© {new Date().getFullYear()} ITR Lead Management</span>
            <span>All rights reserved</span>
          </footer>
        </section>
      </main>
    </div>
  );
}
