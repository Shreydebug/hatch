import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  ExternalLink,
  GitBranch,
  GitCommit,
  Globe2,
  Info,
  MessageSquare,
  Pencil,
  ShieldAlert,
} from "lucide-react";
import { Comments } from "@/components/comments";
import { FollowButton } from "@/components/follow-button";
import { HostedDemo } from "@/components/hosted-demo";
import { Markdown } from "@/components/markdown";
import { MediaGallery } from "@/components/media-gallery";
import { ProjectActions } from "@/components/project-actions";
import { ReportButton } from "@/components/report-button";
import { VoteControl } from "@/components/vote-control";
import { Avatar } from "@/components/avatar";
import {
  AuthorLine,
  CategoryLabel,
  ExternalLinkLabel,
  ProjectGrid,
  SampleMark,
  SectionHead,
  StageBadge,
  StatusBadge,
  TimeAgo,
} from "@/components/ui";
import { categoryMeta, stageMeta } from "@/lib/constants";
import { formatCount, formatDate, timeAgo } from "@/lib/format";
import { optionalPageUser } from "@/lib/page-auth";
import { firstParam, type SearchParams } from "@/lib/query";
import type { VersionView } from "@/lib/types";
import { listComments } from "@/server/comments";
import {
  getProjectDetail,
  getRelatedProjects,
  getVersionForProject,
  getVersionsForProject,
} from "@/server/projects";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
};

function parseVersionId(value: string | undefined): ObjectId | null {
  if (!value || !/^[a-fA-F0-9]{24}$/.test(value)) return null;
  return new ObjectId(value);
}

function versionHref(slug: string, version: VersionView | null) {
  return version ? `/project/${slug}?v=${version.id}` : `/project/${slug}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectDetail(slug);
  if (!project) return { title: "Project not found" };
  return {
    title: project.title,
    description: project.tagline,
    openGraph: {
      title: project.title,
      description: project.tagline,
      type: "article",
      images: project.cover ? [{ url: project.cover.url }] : undefined,
    },
    robots:
      project.status === "published" && project.visibility === "public"
        ? undefined
        : { index: false, follow: false },
  };
}

export default async function ProjectPage({ params, searchParams }: PageProps) {
  const [{ slug }, query, viewer] = await Promise.all([
    params,
    searchParams,
    optionalPageUser(),
  ]);
  const project = await getProjectDetail(slug, viewer);
  if (!project) notFound();

  const projectId = new ObjectId(project.id);
  const requestedVersion = firstParam(query.v);
  let snapshot: VersionView | null = null;
  if (requestedVersion) {
    const versionId = parseVersionId(requestedVersion);
    if (!versionId) notFound();
    snapshot = await getVersionForProject(projectId, versionId);
    if (!snapshot) notFound();
  }

  const versions = await getVersionsForProject(projectId);
  const canComment =
    !snapshot &&
    project.status === "published" &&
    project.moderationStatus === "visible";
  const comments = canComment
    ? await listComments(
        projectId,
        { sort: "best", page: 1, pageSize: 20 },
        viewer,
      )
    : null;
  const related = await getRelatedProjects(
    {
      _id: projectId,
      category: project.category,
      technologiesLower: project.technologies.map((item) => item.toLowerCase()),
    },
    viewer ? new ObjectId(viewer.id) : null,
  );

  const title = snapshot?.title ?? project.title;
  const tagline = snapshot?.tagline ?? project.tagline;
  const description = snapshot?.description ?? project.description;
  const stage = snapshot?.stage ?? project.stage;
  const category = snapshot?.category ?? project.category;
  const technologies = snapshot?.technologies ?? project.technologies;
  const assets = snapshot?.assets ?? project.assets;
  const cover = snapshot?.cover ?? project.cover;
  const demoUrl = snapshot?.demoUrl ?? project.demoUrl;
  const repositoryUrl = snapshot?.repositoryUrl ?? project.repositoryUrl;
  const docsUrl = snapshot?.docsUrl ?? project.docsUrl;
  const previewType = snapshot?.previewType ?? project.previewType;
  const currentVersion = versions.find(
    (version) => version.id === project.currentVersionId,
  );
  const isSnapshot = Boolean(snapshot);
  const viewerId = viewer?.id;

  return (
    <div className="page">
      <div className="shell">
        <div className="detail-topbar">
          <div className="detail-breadcrumbs">
            <Link href="/explore">Explore</Link>
            <span>/</span>
            <Link href={`/explore?category=${category}`}>
              {categoryMeta(category).label}
            </Link>
            <span>/</span>
            <span className="line-clamp-1">{title}</span>
          </div>
          <div className="detail-topbar-actions">
            {versions.length ? (
              <Link href="#versions" className="inline-link">
                {versions.length} {versions.length === 1 ? "iteration" : "iterations"}
              </Link>
            ) : null}
            <span>{formatDate(project.publishedAt ?? project.updatedAt)}</span>
          </div>
        </div>

        <header className="project-masthead">
          <div>
            <div className="project-kicker">
              <CategoryLabel category={category} />
              <span className="divider-dot" />
              <StageBadge stage={stage} />
              {project.versionLabel ? (
                <>
                  <span className="divider-dot" />
                  <span>{snapshot?.versionLabel ?? project.versionLabel}</span>
                </>
              ) : null}
              {project.status !== "published" ? (
                <StatusBadge status={project.status} />
              ) : null}
              {project.moderationStatus === "hidden" ? (
                <StatusBadge status="hidden" label="Hidden" />
              ) : null}
              {project.isSample ? <SampleMark /> : null}
            </div>
            <h1 className="project-detail-title">{title}</h1>
            <p className="project-detail-tagline">{tagline}</p>
            <div className="masthead-author">
              <AuthorLine author={project.author} size="sm" />
              <span className="masthead-meta">
                {project.author.projectCount ?? 0} projects · joined{" "}
                {project.author.createdAt
                  ? new Date(project.author.createdAt).getFullYear()
                  : "recently"}
              </span>
              <span className="masthead-meta">
                updated <TimeAgo value={project.updatedAt} />
              </span>
            </div>
          </div>

          <div className="masthead-actions">
            <VoteControl
              targetType="project"
              targetId={project.id}
              initialScore={project.voteScore}
              initialVote={project.viewerVote ?? 0}
              signedIn={Boolean(viewer)}
              disabled={isSnapshot}
              disabledReason="Snapshots are read-only. Vote on the current project instead."
            />
            <ProjectActions
              projectId={project.id}
              slug={project.slug}
              title={project.title}
              initialBookmarked={Boolean(project.viewerBookmarked)}
              initialBookmarkCount={project.bookmarkCount}
              signedIn={Boolean(viewer)}
              canReport={
                Boolean(viewer) &&
                viewerId !== project.author.id &&
                project.status === "published"
              }
            />
            {project.viewerIsOwner ? (
              <div className="masthead-action-row">
                <Link
                  href={`/studio/${project.id}/edit`}
                  className="btn btn-secondary btn-sm"
                >
                  <Pencil size={11} /> Edit
                </Link>
                {project.status === "published" ? (
                  <Link
                    href={`/studio/${project.id}/iterate`}
                    className="btn btn-secondary btn-sm"
                  >
                    <GitCommit size={11} /> Iterate
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>
        </header>

        <div className="project-stage-row">
          <span>{stageMeta(stage).label}</span>
          <span className="divider-dot" />
          <span>{stageMeta(stage).description}</span>
          <span className="divider-dot" />
          <span>{formatCount(project.voteScore)} votes</span>
          <span className="divider-dot" />
          <span>{formatCount(project.commentCount)} notes</span>
          {project.feedbackRequested ? (
            <>
              <span className="divider-dot" />
              <span className="icon-text">
                <MessageSquare size={10} /> Feedback requested
              </span>
            </>
          ) : null}
        </div>

        <div className="detail-grid">
          <div className="detail-main">
            {snapshot ? (
              <div className="snapshot-banner">
                <span>
                  <span className="mono">Immutable snapshot</span> — viewing{" "}
                  <strong>{snapshot.versionLabel}</strong> from{" "}
                  {formatDate(snapshot.createdAt)}. This page preserves the work as it
                  was published.
                </span>
                <Link href={`/project/${project.slug}`} className="text-link">
                  View current <ArrowUpRight size={11} />
                </Link>
              </div>
            ) : null}

            {cover ? (
              <figure className="project-hero">
                <img src={cover.url} alt={`${title} cover`} />
                <figcaption className="project-hero-caption">
                  <span>
                    Cover · {snapshot?.versionLabel ?? project.versionLabel ?? "current"}
                  </span>
                  <span>
                    {cover.width && cover.height
                      ? `${cover.width} × ${cover.height}`
                      : cover.mimeType}
                  </span>
                </figcaption>
              </figure>
            ) : null}

            {previewType === "hosted" && demoUrl ? (
              <HostedDemo url={demoUrl} title={title} sample={project.isSample} />
            ) : null}

            {previewType === "runnable" ? (
              <div className="notice" data-tone="warning" style={{ marginTop: 18 }}>
                <ShieldAlert size={14} />
                <span>
                  Runnable code environments are not enabled on this deployment. The
                  project is shown as a visual record only; nothing is executed here.
                </span>
              </div>
            ) : null}

            <div className="project-body">
              <Markdown>{description}</Markdown>
            </div>

            {!snapshot && project.feedbackRequested && project.feedbackPrompt ? (
              <div className="feedback-callout">
                <div className="feedback-callout-head">
                  <span className="feedback-callout-title">
                    <MessageSquare size={11} /> The ask
                  </span>
                  {project.isSample ? <SampleMark label="Sample project" /> : null}
                </div>
                <p className="feedback-callout-copy">{project.feedbackPrompt}</p>
                <div className="feedback-callout-actions">
                  <Link href="#comments" className="btn btn-primary btn-sm">
                    Add a considered note <ArrowUpRight size={11} />
                  </Link>
                </div>
              </div>
            ) : null}

            {assets.length ? (
              <section className="gallery-section" aria-labelledby="gallery-title">
                <div className="gallery-head">
                  <h2 className="gallery-title" id="gallery-title">
                    Further views
                  </h2>
                  <span className="gallery-count">
                    {String(assets.length).padStart(2, "0")} assets
                  </span>
                </div>
                <MediaGallery assets={assets} title={title} />
              </section>
            ) : null}

            {versions.length ? (
              <section className="versions-section" id="versions" aria-labelledby="versions-title">
                <div className="versions-head">
                  <div>
                    <span className="eyebrow">Iteration history</span>
                    <h2 className="versions-title" id="versions-title">
                      Every version, <em>kept.</em>
                    </h2>
                  </div>
                  <span className="mono" style={{ color: "var(--muted)" }}>
                    {versions.length} snapshots
                  </span>
                </div>
                <div className="version-list">
                  {versions.map((version) => {
                    const isCurrent = version.id === project.currentVersionId;
                    return (
                      <Link
                        key={version.id}
                        href={versionHref(project.slug, isCurrent ? null : version)}
                        className="version-row"
                        data-current={isCurrent ? "true" : undefined}
                      >
                        <span className="version-label">{version.versionLabel}</span>
                        <span>
                          <span className="version-summary">{version.changeSummary}</span>
                          <span className="version-meta">
                            <span>{version.author.displayName}</span>
                            <span className="divider-dot" />
                            <span>{formatDate(version.createdAt)}</span>
                            {version.linkedFeedback?.length ? (
                              <>
                                <span className="divider-dot" />
                                <span>
                                  answers {version.linkedFeedback.length}{" "}
                                  {version.linkedFeedback.length === 1 ? "note" : "notes"}
                                </span>
                              </>
                            ) : null}
                            {isCurrent ? (
                              <>
                                <span className="divider-dot" />
                                <span>Current</span>
                              </>
                            ) : null}
                          </span>
                          {version.linkedFeedback?.length ? (
                            <span className="version-linked">
                              <strong>Answered feedback:</strong>{" "}
                              {version.linkedFeedback
                                .slice(0, 2)
                                .map((feedback) => `@${feedback.author.username}: ${feedback.body}`)
                                .join(" · ")}
                            </span>
                          ) : null}
                        </span>
                        <span className="version-date">
                          {timeAgo(version.createdAt)}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {canComment && comments ? (
              <section id="comments">
                <Comments
                  projectId={project.id}
                  initial={comments}
                  signedIn={Boolean(viewer)}
                  currentPath={`/project/${project.slug}`}
                />
              </section>
            ) : (
              <section className="comments-section" id="comments">
                <div className="comments-head">
                  <div>
                    <span className="eyebrow">Discussion</span>
                    <h2 className="comments-title">
                      The room is <em>closed</em>
                    </h2>
                  </div>
                </div>
                <div className="notice">
                  <Info size={14} />
                  <span>
                    {snapshot
                      ? "This is a read-only snapshot. Comments belong to the current project."
                      : project.moderationStatus === "hidden"
                        ? "Comments are closed while this project is under moderation review."
                        : project.status === "draft"
                          ? "Comments open when this project is published."
                          : "Comments are not available for this project right now."}
                  </span>
                </div>
                {snapshot ? (
                  <div style={{ marginTop: 12 }}>
                    <Link href={`/project/${project.slug}#comments`} className="text-link">
                      Go to the current discussion <ArrowUpRight size={11} />
                    </Link>
                  </div>
                ) : null}
              </section>
            )}
          </div>

          <aside className="detail-side">
            <div className="detail-side-inner">
              <section className="panel" aria-labelledby="side-author-title">
                <div className="side-author">
                  <div className="side-author-top">
                    <Avatar
                      name={project.author.displayName}
                      src={project.author.avatarUrl}
                      size="lg"
                      sample={project.author.isSample}
                    />
                    <div>
                      <div className="side-author-name" id="side-author-title">
                        {project.author.displayName}
                      </div>
                      <div className="side-author-handle">
                        @{project.author.username}
                      </div>
                    </div>
                  </div>
                  {project.author.bio ? (
                    <p className="side-author-bio">{project.author.bio}</p>
                  ) : null}
                  <div className="side-stats">
                    <div>
                      <div className="side-stat-value">
                        {formatCount(project.author.projectCount ?? 0)}
                      </div>
                      <div className="side-stat-label">Projects</div>
                    </div>
                    <div>
                      <div className="side-stat-value">
                        {formatCount(project.author.followerCount ?? 0)}
                      </div>
                      <div className="side-stat-label">Followers</div>
                    </div>
                  </div>
                  <div className="action-cluster">
                    <FollowButton
                      userId={project.author.id}
                      initialFollowing={project.viewerIsFollowingAuthor}
                      initialCount={project.author.followerCount}
                      signedIn={Boolean(viewer)}
                      disabled={viewerId === project.author.id}
                      compact
                    />
                    <Link
                      href={`/u/${project.author.username}`}
                      className="btn btn-ghost btn-sm"
                    >
                      Profile
                    </Link>
                    {viewer && viewerId !== project.author.id ? (
                      <ReportButton
                        targetType="user"
                        targetId={project.author.id}
                        targetLabel={`@${project.author.username}`}
                        signedIn
                        variant="text"
                      />
                    ) : null}
                  </div>
                </div>
              </section>

              <section className="panel" aria-labelledby="side-links-title">
                <div className="panel-head">
                  <h2 className="panel-title" id="side-links-title">
                    Elsewhere
                  </h2>
                </div>
                <div className="panel-body">
                  <div className="side-links">
                    {repositoryUrl ? (
                      <ExternalLinkLabel href={repositoryUrl}>
                        <GitBranch size={12} />
                        <span>Repository</span>
                      </ExternalLinkLabel>
                    ) : null}
                    {demoUrl ? (
                      <ExternalLinkLabel href={demoUrl}>
                        <Globe2 size={12} />
                        <span>Live demo</span>
                      </ExternalLinkLabel>
                    ) : null}
                    {docsUrl ? (
                      <ExternalLinkLabel href={docsUrl}>
                        <BookOpen size={12} />
                        <span>Documentation</span>
                      </ExternalLinkLabel>
                    ) : null}
                    {project.resources.map((resource) => (
                      <ExternalLinkLabel key={resource.url} href={resource.url}>
                        <ExternalLink size={12} />
                        <span>{resource.label}</span>
                      </ExternalLinkLabel>
                    ))}
                  </div>
                  {!repositoryUrl &&
                  !demoUrl &&
                  !docsUrl &&
                  !project.resources.length ? (
                    <p className="side-note">
                      The maker has not linked an external home for this work yet.
                    </p>
                  ) : null}
                </div>
              </section>

              <section className="panel" aria-labelledby="side-details-title">
                <div className="panel-head">
                  <h2 className="panel-title" id="side-details-title">
                    Details
                  </h2>
                  {project.isSample ? <SampleMark /> : null}
                </div>
                <div className="panel-body">
                  <div className="kv-list">
                    <div className="kv-row">
                      <span className="kv-key">Category</span>
                      <span className="kv-value">{categoryMeta(category).label}</span>
                    </div>
                    <div className="kv-row">
                      <span className="kv-key">Stage</span>
                      <span className="kv-value">{stageMeta(stage).label}</span>
                    </div>
                    <div className="kv-row">
                      <span className="kv-key">Version</span>
                      <span className="kv-value">
                        {snapshot?.versionLabel ?? currentVersion?.versionLabel ?? "—"}
                      </span>
                    </div>
                    <div className="kv-row">
                      <span className="kv-key">Published</span>
                      <span className="kv-value">
                        {project.publishedAt ? formatDate(project.publishedAt) : "Not yet"}
                      </span>
                    </div>
                    <div className="kv-row">
                      <span className="kv-key">Updated</span>
                      <span className="kv-value">{formatDate(project.updatedAt)}</span>
                    </div>
                    <div className="kv-row">
                      <span className="kv-key">Visibility</span>
                      <span className="kv-value">
                        {project.visibility === "public" ? "Public" : "Unlisted"}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              <section className="panel">
                <div className="panel-body">
                  <div className="tag-list">
                    {technologies.map((technology) => (
                      <Link
                        key={technology}
                        href={`/explore?technology=${encodeURIComponent(technology)}`}
                        className="tag"
                      >
                        {technology}
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          </aside>
        </div>

        {related.length ? (
          <section className="versions-section" aria-labelledby="related-title">
            <SectionHead
              eyebrow="Nearby"
              title={
                <span id="related-title">
                  Other work in this <em>orbit</em>
                </span>
              }
              action={
                <Link href="/explore" className="text-link">
                  Keep exploring <ArrowLeft size={11} style={{ transform: "rotate(180deg)" }} />
                </Link>
              }
            />
            <ProjectGrid projects={related} />
          </section>
        ) : null}
      </div>
    </div>
  );
}
