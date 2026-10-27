import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Flag } from "lucide-react";
import { AdminNav } from "@/components/admin-nav";
import { ReportModeration } from "@/components/admin-actions";
import { EmptyState, Pagination, StatusBadge, TimeAgo } from "@/components/ui";
import { requirePageAdmin } from "@/lib/page-auth";
import { formatCount } from "@/lib/format";
import { firstParam, searchParamsToObject, type SearchParams } from "@/lib/query";
import { listReports } from "@/server/moderation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reports",
  description: "Review reported projects, comments, and profiles.",
  robots: { index: false, follow: false },
};

const FILTERS = [
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
  { value: "dismissed", label: "Dismissed" },
  { value: "all", label: "All" },
] as const;

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePageAdmin("/admin/reports");
  const params = await searchParams;
  const rawStatus = firstParam(params.status);
  const status = FILTERS.some((filter) => filter.value === rawStatus)
    ? (rawStatus as (typeof FILTERS)[number]["value"])
    : "open";
  const page = Math.max(1, Math.min(100, Number(firstParam(params.page) ?? 1) || 1));

  const [result, open] = await Promise.all([
    listReports({ status, page }),
    listReports({ status: "open", page: 1, pageSize: 1 }),
  ]);
  const current = searchParamsToObject(params);

  return (
    <div className="page">
      <div className="shell">
        <header className="admin-head">
          <div>
            <span className="eyebrow">Moderation</span>
            <h1 className="admin-title">
              The report <em>queue.</em>
            </h1>
            <p className="admin-sub">
              Read the context before acting. A report is a signal to investigate,
              not a verdict. Hide only what genuinely breaks the community rules.
            </p>
          </div>
          <div className="meta-row">
            <Flag size={12} />
            <span>{formatCount(open.total)} open</span>
          </div>
        </header>

        <div className="admin-shell">
          <AdminNav openReports={open.total} />
          <div className="admin-main">
            <div className="admin-tab-row">
              {FILTERS.map((filter) => (
                <Link
                  key={filter.value}
                  href={
                    filter.value === "open"
                      ? "/admin/reports"
                      : `/admin/reports?status=${filter.value}`
                  }
                  className="filter-chip"
                  data-active={status === filter.value ? "true" : undefined}
                >
                  {filter.label}
                </Link>
              ))}
            </div>

            <div className="admin-section-head">
              <h2 className="admin-section-title">
                {status === "all" ? "All reports" : `${status} reports`}
              </h2>
              <span className="mono" style={{ color: "var(--muted)" }}>
                {formatCount(result.total)} total
              </span>
            </div>

            {result.reports.length ? (
              <>
                <div className="admin-report-list">
                  {result.reports.map((report) => (
                    <article className="admin-report" key={report.id}>
                      <div className="admin-report-main">
                        <div className="admin-report-kicker">
                          <StatusBadge status={report.status} />
                          <span>{report.targetType}</span>
                          <span className="divider-dot" />
                          <span>reported <TimeAgo value={report.createdAt} /></span>
                          <span className="divider-dot" />
                          <span>by @{report.reporter?.username ?? "unknown"}</span>
                        </div>
                        <div className="admin-report-target">
                          {report.targetHref ? (
                            <Link href={report.targetHref} className="inline-link">
                              {report.targetLabel} <ArrowUpRight size={11} />
                            </Link>
                          ) : (
                            report.targetLabel
                          )}
                        </div>
                        {report.targetExcerpt ? (
                          <p className="admin-report-excerpt">{report.targetExcerpt}</p>
                        ) : null}
                        {report.targetAuthor ? (
                          <div className="meta-row" style={{ marginTop: 7 }}>
                            <span>author</span>
                            <Link
                              href={`/u/${report.targetAuthor.username}`}
                              className="inline-link"
                            >
                              @{report.targetAuthor.username}
                            </Link>
                          </div>
                        ) : null}
                        <div className="admin-report-details">
                          <strong>{report.reason.replace(/_/g, " ")}</strong>
                          {report.details ? ` — ${report.details}` : " — no extra details supplied."}
                        </div>
                        {report.status !== "open" ? (
                          <div className="meta-row" style={{ marginTop: 9 }}>
                            <span>closed <TimeAgo value={report.resolvedAt} /></span>
                            {report.moderatorNote ? (
                              <>
                                <span className="divider-dot" />
                                <span>note: {report.moderatorNote}</span>
                              </>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                      <div className="admin-report-side">
                        {report.status === "open" ? (
                          <ReportModeration
                            reportId={report.id}
                            targetLabel={report.targetLabel}
                          />
                        ) : (
                          <div className="admin-empty">
                            This report has been closed. The audit trail is kept.
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
                <Pagination
                  page={page}
                  total={result.total}
                  pageSize={20}
                  basePath="/admin/reports"
                  current={current}
                  label="reports"
                />
              </>
            ) : (
              <div style={{ marginTop: 18 }}>
                <EmptyState
                  title={status === "open" ? "The queue is clear" : "No reports here"}
                  description={
                    status === "open"
                      ? "Nothing is waiting for a moderator. New reports will appear here."
                      : "Try another status filter, or return to the open queue."
                  }
                  actions={
                    <Link href="/admin/reports" className="btn btn-secondary">
                      Open reports
                    </Link>
                  }
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
