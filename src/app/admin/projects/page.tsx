import type { Metadata } from "next";
import Link from "next/link";
import { FolderKanban, Search } from "lucide-react";
import { AdminNav } from "@/components/admin-nav";
import { ProjectModeration } from "@/components/admin-actions";
import { EmptyState, Pagination, SampleMark, StatusBadge, TimeAgo } from "@/components/ui";
import { stageMeta, type Stage } from "@/lib/constants";
import { formatCount } from "@/lib/format";
import { requirePageAdmin } from "@/lib/page-auth";
import { firstParam, searchParamsToObject, type SearchParams } from "@/lib/query";
import { listAdminProjects, listReports } from "@/server/moderation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Projects",
  description: "Review, hide, restore, and archive projects.",
  robots: { index: false, follow: false },
};

const STATUSES = [
  { value: "all", label: "All projects" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
  { value: "archived", label: "Archived" },
  { value: "hidden", label: "Hidden by moderation" },
  { value: "deleted", label: "Deleted" },
] as const;

export default async function AdminProjectsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePageAdmin("/admin/projects");
  const params = await searchParams;
  const q = firstParam(params.q)?.trim().slice(0, 100) || undefined;
  const rawStatus = firstParam(params.status);
  const status = STATUSES.some((entry) => entry.value === rawStatus)
    ? (rawStatus as (typeof STATUSES)[number]["value"])
    : "all";
  const page = Math.max(1, Math.min(100, Number(firstParam(params.page) ?? 1) || 1));

  const [result, open] = await Promise.all([
    listAdminProjects({ q, status, page }),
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
              The <em>projects.</em>
            </h1>
            <p className="admin-sub">
              Hiding removes a project from public feeds without deleting the record.
              Archiving is a status change the builder can see in their studio.
            </p>
          </div>
          <div className="meta-row">
            <FolderKanban size={12} />
            <span>{formatCount(result.total)} matching projects</span>
          </div>
        </header>

        <div className="admin-shell">
          <AdminNav openReports={open.total} />
          <div className="admin-main">
            <form className="admin-filter-form" action="/admin/projects" method="get">
              <label className="sr-only" htmlFor="project-q">
                Search projects
              </label>
              <div className="filter-search">
                <Search size={13} className="filter-search-icon" />
                <input
                  id="project-q"
                  className="input"
                  name="q"
                  defaultValue={q ?? ""}
                  placeholder="Search project titles"
                  maxLength={100}
                />
              </div>
              <label className="sr-only" htmlFor="project-status">
                Project status
              </label>
              <select
                id="project-status"
                className="select"
                name="status"
                defaultValue={status}
              >
                {STATUSES.map((entry) => (
                  <option value={entry.value} key={entry.value}>
                    {entry.label}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn btn-secondary">
                Apply
              </button>
              <Link href="/admin/projects" className="filter-reset">
                Reset
              </Link>
            </form>

            {result.projects.length ? (
              <>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Project</th>
                        <th>Maker</th>
                        <th>Status</th>
                        <th>Engagement</th>
                        <th>Updated</th>
                        <th>Moderate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.projects.map((project) => (
                        <tr
                          key={project.id}
                          className={
                            project.moderationStatus === "hidden" ? "admin-banned" : undefined
                          }
                        >
                          <td>
                            <Link href={`/project/${project.slug}`} className="inline-link">
                              {project.title}
                            </Link>{" "}
                            {project.isSample ? <SampleMark /> : null}
                            <div className="mono">
                              {stageMeta(project.stage as Stage).label} ·{" "}
                              {project.visibility}
                            </div>
                          </td>
                          <td>
                            {project.owner ? (
                              <Link
                                href={`/u/${project.owner.username}`}
                                className="inline-link"
                              >
                                @{project.owner.username}
                              </Link>
                            ) : (
                              <span className="mono">unknown</span>
                            )}
                          </td>
                          <td>
                            <div className="admin-status-row">
                              <StatusBadge status={project.status} />
                              {project.moderationStatus === "hidden" ? (
                                <StatusBadge status="hidden" />
                              ) : null}
                            </div>
                          </td>
                          <td>
                            <span className="mono">
                              {formatCount(project.voteScore)} votes ·{" "}
                              {formatCount(project.commentCount)} notes
                            </span>
                          </td>
                          <td>
                            <TimeAgo value={project.updatedAt} />
                          </td>
                          <td>
                            <ProjectModeration
                              projectId={project.id}
                              title={project.title}
                              moderationStatus={project.moderationStatus}
                              status={project.status}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="admin-pagination">
                  <Pagination
                    page={page}
                    total={result.total}
                    pageSize={25}
                    basePath="/admin/projects"
                    current={current}
                    label="projects"
                  />
                </div>
              </>
            ) : (
              <div style={{ marginTop: 18 }}>
                <EmptyState
                  title="No projects match"
                  description="Try a broader search, another status, or clear the filters."
                  actions={
                    <Link href="/admin/projects" className="btn btn-secondary">
                      Clear filters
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
