"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { apiRequest, ClientApiError, errorMessage } from "@/lib/client-api";
import { useToast } from "@/components/providers";

function safeNext(value: string | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  if (value.includes("\\") || value.includes("\n") || value.includes("\r")) return "/";
  return value;
}

const demoAccounts = [
  {
    label: "Builder demo",
    identifier: "demo@hatch.dev",
    password: "hatch-demo-2026",
  },
  {
    label: "Moderator demo",
    identifier: "admin@hatch.dev",
    password: "hatch-admin-2026",
  },
];

export function AuthForm({
  mode,
  nextPath,
  showDemo,
}: {
  mode: "login" | "signup";
  nextPath?: string;
  showDemo: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});

  function fillDemo(account: (typeof demoAccounts)[number]) {
    setIdentifier(account.identifier);
    setPassword(account.password);
    setError("");
    setFields({});
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    setFields({});
    try {
      if (mode === "login") {
        await apiRequest<{ user: unknown }>("/api/auth/login", {
          method: "POST",
          body: { identifier, password },
        });
        toast({ title: "Welcome back", tone: "success" });
      } else {
        await apiRequest<{ user: unknown }>("/api/auth/signup", {
          method: "POST",
          body: { username, displayName, email, password },
        });
        toast({
          title: "Your account is ready",
          message: "Set up your profile, then share the first version of your work.",
          tone: "success",
        });
      }
      router.push(safeNext(nextPath));
      router.refresh();
    } catch (submitError) {
      if (submitError instanceof ClientApiError) {
        setFields(submitError.fields);
        setError(submitError.message);
      } else {
        setError(errorMessage(submitError));
      }
    } finally {
      setPending(false);
    }
  }

  const altHref =
    mode === "login"
      ? `/signup${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`
      : `/login${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`;

  return (
    <div className="auth-card">
      <div className="eyebrow auth-kicker">
        {mode === "login" ? "Return to the commons" : "Join the commons"}
      </div>
      <h1 className="auth-title">
        {mode === "login" ? (
          <>
            Sign in to <em>keep building.</em>
          </>
        ) : (
          <>
            Make an account. <em>Make a thing.</em>
          </>
        )}
      </h1>
      <p className="auth-sub">
        {mode === "login"
          ? "Your studio, saved work, feedback threads, and the people you follow are waiting."
          : "HATCH is for work in progress, considered feedback, and the iterations that follow."}
      </p>

      <form className="auth-form" onSubmit={submit} noValidate>
        {mode === "login" ? (
          <div className="field">
            <label className="label" htmlFor="identifier">
              Email or username
            </label>
            <input
              id="identifier"
              className="input"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              autoComplete="username"
              aria-invalid={Boolean(fields.identifier)}
              required
            />
            {fields.identifier ? <p className="field-error">{fields.identifier}</p> : null}
          </div>
        ) : (
          <>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="displayName">
                  Name
                </label>
                <input
                  id="displayName"
                  className="input"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  autoComplete="name"
                  aria-invalid={Boolean(fields.displayName)}
                  required
                />
                {fields.displayName ? (
                  <p className="field-error">{fields.displayName}</p>
                ) : null}
              </div>
              <div className="field">
                <label className="label" htmlFor="username">
                  Username
                </label>
                <input
                  id="username"
                  className="input"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  placeholder="lowercase"
                  aria-invalid={Boolean(fields.username)}
                  required
                />
                {fields.username ? <p className="field-error">{fields.username}</p> : null}
              </div>
            </div>
            <div className="field">
              <label className="label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                className="input"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                aria-invalid={Boolean(fields.email)}
                required
              />
              {fields.email ? <p className="field-error">{fields.email}</p> : null}
            </div>
          </>
        )}

        <div className="field">
          <label className="label" htmlFor="password">
            Password
            <span className="label-hint">
              {mode === "signup" ? "10+ characters" : "Never shared"}
            </span>
          </label>
          <input
            id="password"
            className="input"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            aria-invalid={Boolean(fields.password)}
            required
          />
          {fields.password ? <p className="field-error">{fields.password}</p> : null}
        </div>

        {error ? (
          <div className="form-error-summary" role="alert">
            {error}
          </div>
        ) : null}

        <button type="submit" className="btn btn-primary btn-lg auth-submit" disabled={pending}>
          {pending ? (
            <Loader2 size={14} style={{ animation: "spin 700ms linear infinite" }} />
          ) : null}
          {pending
            ? mode === "login"
              ? "Signing in…"
              : "Creating account…"
            : mode === "login"
              ? "Sign in"
              : "Create account"}
          {!pending ? <ArrowRight size={13} /> : null}
        </button>
      </form>

      <div className="auth-alt">
        {mode === "login" ? "New here? " : "Already have an account? "}
        <Link href={altHref}>{mode === "login" ? "Create an account" : "Sign in"}</Link>
      </div>

      {showDemo ? (
        <div className="auth-demo">
          <div className="auth-demo-title">Seeded demo accounts · local development</div>
          <div className="auth-demo-accounts">
            {demoAccounts.map((account) => (
              <div className="auth-demo-account" key={account.identifier}>
                <div>
                  <div>{account.identifier}</div>
                  <span>{account.password}</span>
                </div>
                <button type="button" className="auth-demo-use" onClick={() => fillDemo(account)}>
                  Use account
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
