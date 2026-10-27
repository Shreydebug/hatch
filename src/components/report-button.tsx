"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Flag, Loader2, X } from "lucide-react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { REPORT_REASONS } from "@/lib/constants";
import { useToast } from "@/components/providers";

type ReportTarget = "project" | "comment" | "user";

export function ReportButton({
  targetType,
  targetId,
  targetLabel,
  signedIn,
  variant = "icon",
}: {
  targetType: ReportTarget;
  targetId: string;
  targetLabel: string;
  signedIn: boolean;
  variant?: "icon" | "text" | "link";
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  function start() {
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    setSubmitted(false);
    setError("");
    setOpen(true);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!reason) {
      setError("Choose the reason that best fits.");
      return;
    }
    setPending(true);
    setError("");
    try {
      await apiRequest<{ id: string }>("/api/reports", {
        method: "POST",
        body: {
          targetType,
          targetId,
          reason,
          details: details.trim() || undefined,
        },
      });
      setSubmitted(true);
      toast({
        title: "Report sent",
        message: "A moderator will review it. Thank you for looking out for the community.",
        tone: "success",
      });
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setPending(false);
    }
  }

  const trigger =
    variant === "icon" ? (
      <button
        type="button"
        className="btn btn-ghost"
        onClick={start}
        aria-label={`Report ${targetLabel}`}
        title="Report"
      >
        <Flag size={14} />
      </button>
    ) : variant === "link" ? (
      <button type="button" className="muted-button" onClick={start}>
        Report
      </button>
    ) : (
      <button type="button" className="btn btn-ghost btn-sm" onClick={start}>
        <Flag size={12} />
        Report
      </button>
    );

  return (
    <>
      {trigger}
      {open ? (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="report-title">
            <div className="modal-head">
              <div>
                <div className="modal-kicker">Community safety</div>
                <h2 className="modal-title" id="report-title">
                  {submitted ? "Report received" : `Report ${targetLabel}`}
                </h2>
                <p className="modal-desc">
                  {submitted
                    ? "Moderators will review this against the community guidelines. You will not be identified to the person you reported."
                    : "Reports are reviewed by a human moderator. False or retaliatory reports can affect your account."}
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setOpen(false)}
                aria-label="Close report dialog"
                ref={closeRef}
              >
                <X size={15} />
              </button>
            </div>
            {submitted ? (
              <div className="modal-foot">
                <button type="button" className="btn btn-primary" onClick={() => setOpen(false)}>
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={submit}>
                <div className="modal-body">
                  <div className="report-reasons" role="radiogroup" aria-label="Report reason">
                    {REPORT_REASONS.map((option) => (
                      <label key={option.value} className="report-reason">
                        <input
                          type="radio"
                          name="reason"
                          value={option.value}
                          checked={reason === option.value}
                          onChange={() => setReason(option.value)}
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                  <div className="field report-details">
                    <label className="label" htmlFor="report-details">
                      Context <span className="label-hint">Optional · 2,000 characters</span>
                    </label>
                    <textarea
                      id="report-details"
                      className="textarea"
                      value={details}
                      onChange={(event) => setDetails(event.target.value)}
                      maxLength={2000}
                      placeholder="What should the moderator know? Links, context, or which guideline is at stake."
                    />
                  </div>
                  {error ? (
                    <p className="field-error" role="alert" style={{ marginTop: 10 }}>
                      {error}
                    </p>
                  ) : null}
                </div>
                <div className="modal-foot">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setOpen(false)}
                    disabled={pending}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={pending}>
                    {pending ? (
                      <Loader2 size={13} style={{ animation: "spin 700ms linear infinite" }} />
                    ) : (
                      <Flag size={12} />
                    )}
                    {pending ? "Sending…" : "Submit report"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
