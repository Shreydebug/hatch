"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  GitCommit,
  Loader2,
} from "lucide-react";
import { useToast } from "@/components/providers";
import { apiRequest, ClientApiError, errorMessage } from "@/lib/client-api";
import { timeAgo } from "@/lib/format";

type Feedback = {
  id: string;
  body: string;
  author: string;
  createdAt: string;
};

export function IterationForm({
  projectId,
  slug,
  title,
  currentLabel,
  nextLabel,
  feedback,
}: {
  projectId: string;
  slug: string;
  title: string;
  currentLabel: string | null;
  nextLabel: string;
  feedback: Feedback[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [versionLabel, setVersionLabel] = useState(nextLabel);
  const [changeSummary, setChangeSummary] = useState("");
  const [linked, setLinked] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});

  function toggleFeedback(id: string) {
    setLinked((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setFields({});
    if (!versionLabel.trim()) {
      setFields({ versionLabel: "Add a version label." });
      setError("Add a version label.");
      return;
    }
    if (changeSummary.trim().length < 10) {
      setFields({ changeSummary: "Explain what changed (10+ characters)." });
      setError("Explain what changed (10+ characters).");
      return;
    }
    setPending(true);
    try {
      const result = await apiRequest<{ id: string; versionLabel: string }>(
        `/api/projects/${projectId}/versions`,
        {
          method: "POST",
          body: {
            versionLabel: versionLabel.trim(),
            changeSummary: changeSummary.trim(),
            linkedFeedbackIds: linked,
          },
        },
      );
      toast({
        title: `${result.versionLabel} published`,
        message: "An immutable snapshot now sits in the iteration history.",
        tone: "success",
      });
      router.push(`/project/${slug}?v=${result.id}`);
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

  return (
    <form onSubmit={submit} noValidate>
      {error ? (
        <div className="form-error-summary" role="alert" style={{ marginBottom: 14 }}>
          <AlertCircle size={14} />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="form-stack">
        <div className="form-section">
          <div className="form-section-head">
            <div>
              <h2 className="form-section-title">Name this iteration</h2>
              <p className="form-section-desc">
                Publishing a snapshot captures the current title, description, media,
                links, and preview settings exactly as they are now. It cannot be edited
                afterwards.
              </p>
            </div>
            <GitCommit size={18} color="var(--muted)" />
          </div>
          <div className="form-stack">
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="versionLabel">
                  Version label <span className="label-hint">Required</span>
                </label>
                <input
                  id="versionLabel"
                  className="input"
                  value={versionLabel}
                  onChange={(event) => setVersionLabel(event.target.value)}
                  maxLength={20}
                  aria-invalid={Boolean(fields.versionLabel)}
                  placeholder="v2"
                />
                {fields.versionLabel ? <p className="field-error">{fields.versionLabel}</p> : null}
                <p className="hint">
                  Letters, numbers, dots, and dashes. Must be unique for this project.
                  {currentLabel ? ` Current snapshot: ${currentLabel}.` : ""}
                </p>
              </div>
              <div className="field">
                <span className="label">Snapshot of</span>
                <div className="notice" style={{ minHeight: 43 }}>
                  <span>
                    <strong>{title}</strong> — the current project state.
                  </span>
                </div>
              </div>
            </div>

            <div className="field">
              <label className="label" htmlFor="changeSummary">
                What changed? <span className="label-hint">10–1000 characters</span>
              </label>
              <textarea
                id="changeSummary"
                className="textarea"
                value={changeSummary}
                onChange={(event) => setChangeSummary(event.target.value)}
                maxLength={1000}
                aria-invalid={Boolean(fields.changeSummary)}
                placeholder="Describe the change, the reasoning behind it, and anything you are still unsure about. This is what makes the history useful."
                style={{ minHeight: 160 }}
                autoFocus
              />
              {fields.changeSummary ? (
                <p className="field-error">{fields.changeSummary}</p>
              ) : null}
              <p className="hint">{changeSummary.trim().length}/1000</p>
            </div>
          </div>
        </div>

        <div className="form-section">
          <div className="form-section-head">
            <div>
              <h2 className="form-section-title">Link resolved feedback</h2>
              <p className="form-section-desc">
                Connect the notes this iteration addresses. Linked feedback is marked as
                addressed in the new snapshot, and the author is notified.
              </p>
            </div>
            <span className="form-caption">{linked.length} linked</span>
          </div>
          {feedback.length ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              {feedback.map((item) => (
                <label className="report-reason" key={item.id}>
                  <input
                    type="checkbox"
                    checked={linked.includes(item.id)}
                    onChange={() => toggleFeedback(item.id)}
                  />
                  <span>
                    <span style={{ display: "block", color: "var(--ink-soft)" }}>
                      {item.body.length > 220 ? `${item.body.slice(0, 219)}…` : item.body}
                    </span>
                    <span className="comment-time" style={{ display: "block", marginTop: 4 }}>
                      @{item.author} · {timeAgo(item.createdAt)}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <div className="admin-empty">
              No resolved feedback is waiting to be linked. You can still publish an
              iteration with a clear changelog.
            </div>
          )}
        </div>

        <div className="notice" data-tone="warning">
          <Check size={14} />
          <span>
            This creates a permanent version. Future edits to the project will not alter
            this snapshot. The public project page will show the new version while the
            history keeps every prior state.
          </span>
        </div>
      </div>

      <div className="form-actions" style={{ marginTop: 22 }}>
        <Link href={`/project/${slug}`} className="btn btn-secondary">
          <ArrowLeft size={12} /> Cancel
        </Link>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? (
            <Loader2 size={12} style={{ animation: "spin 700ms linear infinite" }} />
          ) : (
            <GitCommit size={12} />
          )}
          {pending ? "Publishing snapshot…" : "Publish iteration"}
          {!pending ? <ArrowRight size={12} /> : null}
        </button>
      </div>
    </form>
  );
}
