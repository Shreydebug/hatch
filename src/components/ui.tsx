import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { Avatar } from "@/components/avatar";
import { LogoMark } from "@/components/logo";
import {
  categoryMeta,
  stageMeta,
  type Category,
  type Stage,
} from "@/lib/constants";
import { formatCount, timeAgo } from "@/lib/format";
import { buildQuery, pageNumbers, type SearchParams } from "@/lib/query";
import type {
  AssetView,
  AuthorView,
  ProjectCardView,
} from "@/lib/types";

export function StageBadge({ stage }: { stage: Stage }) {
  const meta = stageMeta(stage);
  return (
    <span className="stage-badge" data-stage={stage}>
      <span className="stage-dot" />
      {meta.short}
    </span>
  );
}

export function SampleMark({ label = "Sample" }: { label?: string }) {
  return <span className="sample-mark">{label}</span>;
}

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  return (
    <span className="status-badge" data-status={status}>
      {label ?? status}
    </span>
  );
}

export function CategoryLabel({ category }: { category: Category }) {
  return <span>{categoryMeta(category).label}</span>;
}

export function AuthorLine({
  author,
  size = "sm",
  href = true,
  className,
}: {
  author: AuthorView;
  size?: "xs" | "sm" | "md";
  href?: boolean;
  className?: string;
}) {
  const content = (
    <>
      <Avatar
        name={author.displayName}
        src={author.avatarUrl}
        size={size}
        sample={author.isSample}
      />
      <span className="author-line-text">
        <span className="author-name">{author.displayName}</span>
        <span className="author-meta">
          @{author.username}
          {author.isSample ? <SampleMark /> : null}
        </span>
      </span>
    </>
  );

  if (!href) {
    return <span className={`author-line ${className ?? ""}`}>{content}</span>;
  }
  return (
    <Link
      href={`/u/${author.username}`}
      className={`author-line ${className ?? ""}`}
      aria-label={`View ${author.displayName}'s profile`}
    >
      {content}
    </Link>
  );
}

function Cover({
  cover,
  title,
  index,
  signal,
}: {
  cover: AssetView | null;
  title: string;
  index?: number;
  signal?: string;
}) {
  return (
    <span className="project-cover">
      {cover ? (
        <img src={cover.url} alt={`${title} cover`} loading="lazy" />
      ) : (
        <span className="cover-placeholder" aria-hidden="true">
          <LogoMark size={38} />
        </span>
      )}
      {index !== undefined ? (
        <span className="cover-overlay">
          <span className="cover-index">{String(index + 1).padStart(2, "0")}</span>
          {signal ? <span className="cover-signal">{signal}</span> : null}
        </span>
      ) : signal ? (
        <span className="cover-overlay">
          <span className="cover-signal">{signal}</span>
        </span>
      ) : null}
    </span>
  );
}

export function ProjectCard({
  project,
  index,
  view = "grid",
}: {
  project: ProjectCardView;
  index?: number;
  view?: "grid" | "list";
}) {
  const href = `/project/${project.slug}`;
  return (
    <article className="project-card">
      <Link href={href} aria-label={project.title}>
        <Cover
          cover={project.cover}
          title={project.title}
          index={view === "grid" ? index : undefined}
          signal={
            project.feedbackRequested
              ? "Needs feedback"
              : project.isSample
                ? "Sample"
                : undefined
          }
        />
      </Link>
      <div className="project-card-body">
        <div className="project-meta">
          <span>{categoryMeta(project.category).label}</span>
          <span className="divider-dot" />
          <StageBadge stage={project.stage} />
          {project.versionLabel ? (
            <>
              <span className="divider-dot" />
              <span>{project.versionLabel}</span>
            </>
          ) : null}
        </div>
        <h3 className="project-title">
          <Link href={href}>{project.title}</Link>
        </h3>
        <p className="project-tagline line-clamp-2">{project.tagline}</p>
        <div className="project-card-footer">
          <AuthorLine author={project.author} size="xs" />
          <div className="card-metrics" aria-label="Project engagement">
            <span className="card-metric" title="Votes">
              <Sparkles size={11} strokeWidth={1.6} />
              {formatCount(project.voteScore)}
            </span>
            <span className="card-metric" title="Comments">
              <MessageSquare size={11} strokeWidth={1.6} />
              {formatCount(project.commentCount)}
            </span>
            <span className="card-metric" title="Bookmarks">
              <Bookmark size={11} strokeWidth={1.6} />
              {formatCount(project.bookmarkCount)}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProjectGrid({
  projects,
  view = "grid",
}: {
  projects: ProjectCardView[];
  view?: "grid" | "list";
}) {
  return (
    <div className="project-grid" data-view={view}>
      {projects.map((project, index) => (
        <ProjectCard key={project.id} project={project} index={index} view={view} />
      ))}
    </div>
  );
}

export function SectionHead({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-head">
      <div>
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h2 className="section-head-title">{title}</h2>
        {description ? <p className="section-head-desc">{description}</p> : null}
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actions,
  icon,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-mark">{icon ?? <LogoMark size={26} />}</div>
      <h3 className="empty-title">{title}</h3>
      {description ? <p className="empty-desc">{description}</p> : null}
      {actions ? <div className="empty-actions">{actions}</div> : null}
    </div>
  );
}

export function Pagination({
  page,
  total,
  pageSize,
  basePath,
  current = {},
  label = "projects",
}: {
  page: number;
  total: number;
  pageSize: number;
  basePath: string;
  current?: SearchParams | Record<string, string>;
  label?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  const pages = pageNumbers(page, totalPages);
  const prevHref = `${basePath}${buildQuery(current, { page: Math.max(1, page - 1) })}`;
  const nextHref = `${basePath}${buildQuery(current, {
    page: Math.min(totalPages, page + 1),
  })}`;
  return (
    <nav className="pagination" aria-label={`${label} pagination`}>
      <span>
        Page {page} of {totalPages} · {formatCount(total)} {label}
      </span>
      <div className="pagination-pages">
        <Link
          href={prevHref}
          className="page-link"
          aria-disabled={page <= 1}
          aria-label="Previous page"
        >
          <ArrowLeft size={12} />
        </Link>
        {pages.map((value, index) =>
          value === "ellipsis" ? (
            <span key={`e-${index}`} className="page-ellipsis">
              …
            </span>
          ) : (
            <Link
              key={value}
              href={`${basePath}${buildQuery(current, { page: value })}`}
              className="page-link"
              data-active={value === page}
              aria-current={value === page ? "page" : undefined}
            >
              {value}
            </Link>
          ),
        )}
        <Link
          href={nextHref}
          className="page-link"
          aria-disabled={page >= totalPages}
          aria-label="Next page"
        >
          <ArrowRight size={12} />
        </Link>
      </div>
    </nav>
  );
}

export function ExternalLinkLabel({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="side-link"
    >
      <span className="side-link-label">{children}</span>
      <ArrowUpRight size={12} className="side-link-arrow" />
    </a>
  );
}

export function TimeAgo({ value }: { value: string | null }) {
  if (!value) return null;
  return <time dateTime={value}>{timeAgo(value)}</time>;
}
