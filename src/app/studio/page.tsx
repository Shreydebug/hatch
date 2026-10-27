import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  GitCommit,
  MessageSquare,
  Plus,
  Sparkles,
} from "lucide-react";
import { StudioActions } from "@/components/studio-actions";
import {
  EmptyState,
  SampleMark,
  StageBadge,
  StatusBadge,
  TimeAgo,
} from "@/components/ui";
import { categoryMeta } from "@/lib/constants";
import { formatCount } from "@/lib/format";
import { requirePageUser } from "@/lib/page-auth";
import { firstParam, type SearchParams } from "@/lib/query";
import { getStudioProjects, getStudioStats } from "@/server/projects";
import { ObjectId } from "mongodb";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio",
  description: "Manage drafts, published projects, and iteration history.",
};

const FILTERS = [
  { value: "all", label: "All work" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
  { value: "archived", label: "Archived" },
] as const;

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requirePageUser("/studio");
  const params = await searchParams;
  const rawStatus = firstParam(params.status);
  const status = FILTERS.some((filter) => filter.value === rawStatus)
    ? (rawStatus as (typeof FILTERS)[number]["value"])
    : "all";

  const ownerId = new ObjectId(user.id);
  const [projects, stats] = await Promise.all([
    getStudioProjects(ownerId),
    getStudioStats(ownerId),
  ]);
  const visible =
    status === "all"
      ? projects
      : projects.filter((project) => project.status === status);

  return (
    <div className="page">
      <div className="shell">
        <header className="studio-head">
          <div>
            <span className="eyebrow">Your workshop</span>
            <h1 className="studio-title">
              The <em>studio.</em>
            </h1>
          </div>
          <div className="studio-head-actions">
            <Link href="/settings" className="btn btn-secondary">
              Profile settings
            </Link>
            <Link href="/submit" className="btn btn-primary">
              <Plus size={12} /> New project
            </Link>
          </div>
        </header>

        <div className="studio-stats" aria-label="Studio totals">
          <div className="studio-stat">
            <div className="studio-stat-value">{formatCount(stats.published)}</div>
            <div className="studio-stat-label">Published</div>
          </div>
          <div className="studio-stat">
            <div className="studio-stat-value">{formatCount(stats.drafts)}</div>
            <div className="studio-stat-label">Drafts</div>
          </div>
          <div className="studio-stat">
            <div className="studio-stat-value">{formatCount(stats.votes)}</div>
            <div className="studio-stat-label">Vote score</div>
          </div>
          <div className="studio-stat">
            <div className="studio-stat-value">{formatCount(stats.comments)}</div>
            <div className="studio-stat-label">Notes received</div>
          </div>
          <div className="studio-stat">
            <div className="studio-stat-value">{formatCount(stats.resolved)}</div>
            <div className="studio-stat-label">Feedback resolved</div>
          </div>
        </div>

        <div className="studio-toolbar">
          <div className="feed-tabs" role="tablist" aria-label="Filter studio">
            {FILTERS.map((filter) => (
              <Link
                key={filter.value}
                href={filter.value === "all" ? "/studio" : `/studio?status=${filter.value}`}
                className="feed-tab"
                data-active={status === filter.value ? "true" : undefined}
                role="tab"
                aria-selected={status === filter.value}
              >
                {filter.label}
                <span className="feed-tab-count">
                  {filter.value === "all"
                    ? projects.length
                    : projects.filter((project) => project.status === filter.value)
                        .length}
                </span>
              </Link>
            ))}
          </div>
          <span className="studio-toolbar-title">
            {visible.length} {visible.length === 1 ? "project" : "projects"}
          </span>
        </div>

        {visible.length ? (
          <div className="studio-list">
            {visible.map((project) => (
              <article className="studio-row" key={project.id}>
                <Link
                  href={`/project/${project.slug}`}
                  className="studio-row-cover"
                  aria-label={`View ${project.title}`}
                >
                  {project.cover ? (
                    <img src={project.cover.url} alt={`${project.title} cover`} loading="lazy" />
                  ) : (
                    <span className="cover-placeholder" aria-hidden="true" />
                  )}
                </Link>
                <div className="studio-row-main">
                  <div className="studio-row-title">
                    <Link href={`/project/${project.slug}`}>{project.title}</Link>
                    <StatusBadge status={project.status} />
                    {project.moderationStatus === "hidden" ? (
                      <StatusBadge status="hidden" label="Hidden by moderator" />
                    ) : null}
                    {project.isSample ? <SampleMark /> : null}
                  </div>
                  <div className="studio-row-meta">
                    <span>{categoryMeta(project.category).label}</span>
                    <span className="divider-dot" />
                    <StageBadge stage={project.stage} />
                    {project.versionLabel ? (
                      <>
                        <span className="divider-dot" />
                        <span>{project.versionLabel}</span>
                      </>
                    ) : null}
                    <span className="divider-dot" />
                    <span>updated <TimeAgo value={project.updatedAt} /></span>
                    {project.visibility === "unlisted" ? (
                      <>
                        <span className="divider-dot" />
                        <span>Unlisted</span>
                      </>
                    ) : null}
                  </div>
                  <div className="studio-row-metrics">
                    <span className="icon-text">
                      <Sparkles size={10} /> {formatCount(project.voteScore)}
                    </span>
                    <span className="icon-text">
                      <MessageSquare size={10} /> {formatCount(project.commentCount)}
                    </span>
                    {project.feedbackRequested ? (
                      <span className="icon-text">
                        <GitCommit size={10} /> Feedback requested
                      </span>
                    ) : null}
                  </div>
                </div>
                <StudioActions
                  projectId={project.id}
                  slug={project.slug}
                  title={project.title}
                  status={project.status}
                />
              </article>
            ))}
          </div>
        ) : (
          <div style={{ marginTop: 24 }}>
            <EmptyState
              title={
                projects.length
                  ? "Nothing in this drawer"
                  : "Your studio is empty — for now"
              }
              description={
                projects.length
                  ? "Try another status filter. Every project stays here unless it is deleted."
                  : "A sketch, a prototype, a question. Start with a draft and publish when it is ready for a real look."
              }
              actions={
                <>
                  {projects.length ? (
                    <Link href="/studio" className="btn btn-secondary">
                      All work
                    </Link>
                  ) : null}
                  <Link href="/submit" className="btn btn-primary">
                    Share a project <ArrowRight size={12} />
                  </Link>
                </>
              }
            />
          </div>
        )}

        <div className="notice" style={{ marginTop: 28 }}>
          <GitCommit size={14} />
          <span>
            Editing a project changes its current state. To preserve a moment in the
            history, open the project and choose <strong>Iterate</strong> after your
            edits. Iterations are immutable.
          </span>
        </div>
      </div>
    </div>
  );
}
