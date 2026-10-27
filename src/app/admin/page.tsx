import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Database, ShieldCheck } from "lucide-react";
import { AdminNav } from "@/components/admin-nav";
import { StatusBadge, TimeAgo } from "@/components/ui";
import { requirePageAdmin } from "@/lib/page-auth";
import { formatCount } from "@/lib/format";
import { getAdminOverview } from "@/server/moderation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Moderation",
  description: "HATCH moderation overview: reports, people, projects, and the audit trail.",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  await requirePageAdmin("/admin");
  const overview = await getAdminOverview();

  return (
    <div className="page">
      <div className="shell">
        <header className="admin-head">
          <div>
            <span className="eyebrow">The back room</span>
            <h1 className="admin-title">
              Moderation, <em>plainly.</em>
            </h1>
            <p className="admin-sub">
              Human review for reported work. Every action below is recorded with the
              moderator, target, note, and time.
            </p>
          </div>
          <div className="meta-row">
            <ShieldCheck size={12} />
            <span>Administrator</span>
            <span className="divider-dot" />
            <Database size={12} />
            <span>{overview.storageMode === "s3" ? "S3 storage" : "Local storage"}</span>
          </div>
        </header>

        <div className="admin-shell">
          <AdminNav openReports={overview.openReports} />
          <div className="admin-main">
            <div className="admin-overview-grid">
              <div className="admin-metric">
                <div className="admin-metric-value">{formatCount(overview.openReports)}</div>
                <div className="admin-metric-label">Open reports</div>
              </div>
              <div className="admin-metric">
                <div className="admin-metric-value">{formatCount(overview.totalUsers)}</div>
                <div className="admin-metric-label">Accounts</div>
              </div>
              <div className="admin-metric">
                <div className="admin-metric-value">
                  {formatCount(overview.publishedProjects)}
                </div>
                <div className="admin-metric-label">Published projects</div>
              </div>
              <div className="admin-metric">
                <div className="admin-metric-value">
                  {formatCount(overview.hiddenProjects)}
                </div>
                <div className="admin-metric-label">Hidden projects</div>
              </div>
            </div>

            <section className="admin-section" aria-labelledby="recent-reports-title">
              <div className="admin-section-head">
                <h2 className="admin-section-title" id="recent-reports-title">
                  Open report queue
                </h2>
                <Link href="/admin/reports" className="text-link">
                  All reports <ArrowRight size={10} />
                </Link>
              </div>
              {overview.recentReports.length ? (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Target</th>
                        <th>Reason</th>
                        <th>Reported</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.recentReports.map((report) => (
                        <tr key={report.id}>
                          <td>
                            {report.targetHref ? (
                              <Link href={report.targetHref} className="inline-link">
                                {report.targetLabel}
                              </Link>
                            ) : (
                              report.targetLabel
                            )}
                            <div className="mono">{report.targetType}</div>
                          </td>
                          <td>{report.reason.replace(/_/g, " ")}</td>
                          <td>
                            <TimeAgo value={report.createdAt} />
                            <div className="mono">
                              by @{report.reporter?.username ?? "unknown"}
                            </div>
                          </td>
                          <td>
                            <StatusBadge status={report.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="admin-empty">
                  The report queue is clear. Nothing needs a moderator right now.
                </div>
              )}
            </section>

            <section className="admin-section" aria-labelledby="audit-title">
              <div className="admin-section-head">
                <h2 className="admin-section-title" id="audit-title">
                  Recent moderation actions
                </h2>
                <span className="mono" style={{ color: "var(--muted)" }}>
                  {formatCount(overview.hiddenComments)} hidden comments
                </span>
              </div>
              {overview.recentActions.length ? (
                <div className="admin-audit">
                  {overview.recentActions.map((action) => (
                    <div className="admin-audit-row" key={action.id}>
                      <span className="admin-audit-action">{action.action}</span>
                      <span className="admin-audit-meta">
                        {action.targetType} · {action.targetId.slice(-6)} ·{" "}
                        {action.moderator ? `@${action.moderator.username}` : "unknown"} ·{" "}
                        <TimeAgo value={action.createdAt} />
                        {action.note ? ` · ${action.note}` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="admin-empty">No moderation actions have been recorded yet.</div>
              )}
            </section>

            <div className="notice" style={{ marginTop: 24 }}>
              <ShieldCheck size={14} />
              <span>
                Moderators can hide projects and comments, suspend accounts, restore
                visibility, and archive work. Hiding is reversible; deletion by a
                builder is a soft delete.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
