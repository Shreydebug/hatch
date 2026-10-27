"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/providers";
import { apiRequest, errorMessage } from "@/lib/client-api";

function useAdminAction(endpoint: string) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, setPending] = useState<string | null>(null);

  async function run(
    action: string,
    note: string,
    options: { confirm?: string; success: string } = { success: "Action recorded" },
  ) {
    if (pending) return;
    if (options.confirm && !window.confirm(options.confirm)) return;
    setPending(action);
    try {
      await apiRequest<{ updated: boolean }>(endpoint, {
        method: "PATCH",
        body: { action, note: note.trim() || undefined },
      });
      toast({ title: options.success, tone: "success" });
      router.refresh();
    } catch (error) {
      toast({
        title: "Moderation action failed",
        message: errorMessage(error),
        tone: "error",
      });
    } finally {
      setPending(null);
    }
  }

  return { pending, run };
}

function PendingIcon({ pending }: { pending: boolean }) {
  return pending ? (
    <Loader2 size={10} style={{ animation: "spin 700ms linear infinite" }} />
  ) : null;
}

export function ReportModeration({
  reportId,
  targetLabel,
}: {
  reportId: string;
  targetLabel: string;
}) {
  const [note, setNote] = useState("");
  const { pending, run } = useAdminAction(`/api/admin/reports/${reportId}`);

  return (
    <div className="admin-action-form">
      <label className="sr-only" htmlFor={`report-note-${reportId}`}>
        Moderator note
      </label>
      <input
        id={`report-note-${reportId}`}
        className="admin-note"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Moderator note (optional)"
        maxLength={1000}
      />
      <div className="admin-report-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={pending !== null}
          onClick={() => void run("resolve", note, { success: "Report resolved" })}
        >
          <PendingIcon pending={pending === "resolve"} />
          Resolve
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={pending !== null}
          onClick={() => void run("dismiss", note, { success: "Report dismissed" })}
        >
          <PendingIcon pending={pending === "dismiss"} />
          Dismiss
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={pending !== null}
          onClick={() =>
            void run("hide_target", note, {
              confirm: `Hide “${targetLabel}” from public view?`,
              success: "Target hidden",
            })
          }
        >
          <PendingIcon pending={pending === "hide_target"} />
          Hide target
        </button>
        <button
          type="button"
          className="btn btn-danger"
          disabled={pending !== null}
          onClick={() =>
            void run("suspend_author", note, {
              confirm: "Suspend the author of this content? All of their sessions will be revoked.",
              success: "Author suspended",
            })
          }
        >
          <PendingIcon pending={pending === "suspend_author"} />
          Suspend author
        </button>
      </div>
    </div>
  );
}

export function UserModeration({
  userId,
  username,
  role,
  status,
  isSelf,
}: {
  userId: string;
  username: string;
  role: "user" | "admin";
  status: "active" | "suspended";
  isSelf: boolean;
}) {
  const [note, setNote] = useState("");
  const { pending, run } = useAdminAction(`/api/admin/users/${userId}`);

  if (isSelf) {
    return <span className="mono" style={{ color: "var(--muted)" }}>This is you</span>;
  }

  return (
    <div className="admin-action-form">
      <label className="sr-only" htmlFor={`user-note-${userId}`}>
        Moderator note
      </label>
      <input
        id={`user-note-${userId}`}
        className="admin-note"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Moderator note (optional)"
        maxLength={1000}
      />
      <div className="admin-actions">
        {status === "active" ? (
          <button
            type="button"
            className="btn btn-danger"
            disabled={pending !== null}
            onClick={() =>
              void run("suspend", note, {
                confirm: `Suspend @${username}? Their sessions will be revoked.`,
                success: "Account suspended",
              })
            }
          >
            <PendingIcon pending={pending === "suspend"} />
            Suspend
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={pending !== null}
            onClick={() => void run("restore", note, { success: "Account restored" })}
          >
            <PendingIcon pending={pending === "restore"} />
            Restore
          </button>
        )}
        {role === "user" ? (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={pending !== null}
            onClick={() =>
              void run("make_admin", note, {
                confirm: `Give @${username} administrator access?`,
                success: "Administrator granted",
              })
            }
          >
            <PendingIcon pending={pending === "make_admin"} />
            Make admin
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={pending !== null}
            onClick={() =>
              void run("make_user", note, {
                confirm: `Remove administrator access from @${username}?`,
                success: "Administrator removed",
              })
            }
          >
            <PendingIcon pending={pending === "make_user"} />
            Make user
          </button>
        )}
      </div>
    </div>
  );
}

export function ProjectModeration({
  projectId,
  title,
  moderationStatus,
  status,
}: {
  projectId: string;
  title: string;
  moderationStatus: string;
  status: string;
}) {
  const [note, setNote] = useState("");
  const { pending, run } = useAdminAction(`/api/admin/projects/${projectId}`);

  return (
    <div className="admin-action-form">
      <label className="sr-only" htmlFor={`project-note-${projectId}`}>
        Moderator note
      </label>
      <input
        id={`project-note-${projectId}`}
        className="admin-note"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Moderator note (optional)"
        maxLength={1000}
      />
      <div className="admin-actions">
        {moderationStatus === "hidden" ? (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={pending !== null}
            onClick={() =>
              void run("restore", note, { success: "Project restored" })
            }
          >
            <PendingIcon pending={pending === "restore"} />
            Restore visibility
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-danger"
            disabled={pending !== null}
            onClick={() =>
              void run("hide", note, {
                confirm: `Hide “${title}” from public view?`,
                success: "Project hidden",
              })
            }
          >
            <PendingIcon pending={pending === "hide"} />
            Hide
          </button>
        )}
        {status !== "archived" && status !== "deleted" ? (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={pending !== null}
            onClick={() =>
              void run("archive", note, {
                confirm: `Archive “${title}”? It will leave public feeds.`,
                success: "Project archived",
              })
            }
          >
            <PendingIcon pending={pending === "archive"} />
            Archive
          </button>
        ) : null}
      </div>
    </div>
  );
}
