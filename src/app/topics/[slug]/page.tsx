import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, MessageSquare, Sparkles } from "lucide-react";
import {
  EmptyState,
  Pagination,
  ProjectGrid,
  SampleMark,
  StageBadge,
} from "@/components/ui";
import { categoryMeta } from "@/lib/constants";
import { formatCount, timeAgo } from "@/lib/format";
import { optionalPageUser } from "@/lib/page-auth";
import {
  firstParam,
  searchParamsToObject,
  type SearchParams,
} from "@/lib/query";
import { getTopic, listFeed } from "@/server/projects";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const topic = await getTopic(slug);
  if (!topic) return { title: "Topic not found" };
  return {
    title: topic.name,
    description: topic.description,
  };
}

export default async function TopicPage({ params, searchParams }: PageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const topic = await getTopic(slug);
  if (!topic) notFound();

  const viewer = await optionalPageUser();
  const page = Math.max(1, Math.min(100, Number(firstParam(query.page) ?? 1) || 1));
  const sortParam = firstParam(query.sort);
  const sort =
    sortParam === "trending" || sortParam === "updated" || sortParam === "top"
      ? sortParam
      : "fresh";

  const feed = await listFeed(
    { mode: sort === "trending" ? "trending" : "fresh", page, topic: slug, sort },
    viewer,
  );
  const current = searchParamsToObject(query);
  const featured = sort === "fresh" && page === 1 ? feed.projects[0] : undefined;
  const rest = featured
    ? feed.projects.filter((project) => project.id !== featured.id)
    : feed.projects;

  return (
    <div className="page">
      <div className="shell">
        <header className="topic-hero">
          <div>
            <div className="detail-breadcrumbs" style={{ marginBottom: 14 }}>
              <Link href="/topics">Topics</Link>
              <span>/</span>
              <span>{topic.name}</span>
            </div>
            <span className="eyebrow">A room for the work</span>
            <h1 className="topic-hero-title">{topic.name}</h1>
            {topic.technologies.length ? (
              <div className="topic-hero-tech">
                {topic.technologies.map((technology) => (
                  <Link
                    key={technology}
                    href={`/explore?technology=${encodeURIComponent(technology)}`}
                    className="tag"
                  >
                    {technology}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
          <div>
            <p className="topic-hero-desc">{topic.description}</p>
            <div className="meta-row" style={{ marginTop: 14 }}>
              <span>
                {formatCount(topic.projectCount)}{" "}
                {topic.projectCount === 1 ? "project" : "projects"}
              </span>
              {topic.category ? (
                <>
                  <span className="divider-dot" />
                  <span>{categoryMeta(topic.category).label}</span>
                </>
              ) : null}
            </div>
          </div>
        </header>

        {featured ? (
          <section className="home-featured" style={{ borderBottom: "1px solid var(--line)" }}>
            <Link
              href={`/project/${featured.slug}`}
              className="featured-visual"
              aria-label={`View ${featured.title}`}
            >
              <span className="featured-tag">In this room</span>
              {featured.cover ? (
                <img
                  src={featured.cover.url}
                  alt={`${featured.title} cover`}
                  loading="eager"
                />
              ) : (
                <span className="cover-placeholder" aria-hidden="true" />
              )}
            </Link>
            <div className="featured-copy">
              <div className="project-meta">
                <span>{categoryMeta(featured.category).label}</span>
                <span className="divider-dot" />
                <StageBadge stage={featured.stage} />
                {featured.versionLabel ? (
                  <>
                    <span className="divider-dot" />
                    <span>{featured.versionLabel}</span>
                  </>
                ) : null}
              </div>
              <h2 className="featured-title">
                <Link href={`/project/${featured.slug}`}>{featured.title}</Link>
              </h2>
              <p className="featured-tagline">{featured.tagline}</p>
              <div className="featured-meta">
                <span>@{featured.author.username}</span>
                <span className="divider-dot" />
                <span>{timeAgo(featured.updatedAt)}</span>
                <span className="divider-dot" />
                <span className="icon-text">
                  <Sparkles size={11} /> {formatCount(featured.voteScore)}
                </span>
                <span className="icon-text">
                  <MessageSquare size={11} /> {formatCount(featured.commentCount)}
                </span>
                {featured.isSample ? <SampleMark /> : null}
              </div>
              <div className="featured-cta">
                <Link href={`/project/${featured.slug}`} className="btn btn-secondary">
                  See the work <ArrowUpRight size={12} />
                </Link>
              </div>
            </div>
          </section>
        ) : null}

        <div className="result-bar" style={{ marginTop: 24 }}>
          <span>
            {formatCount(feed.total)} {feed.total === 1 ? "project" : "projects"} in{" "}
            {topic.name}
          </span>
          <div className="feed-toolbar-right">
            <div className="result-sort">
              <Link
                href={`/topics/${slug}`}
                data-active={sort === "fresh" ? "true" : undefined}
              >
                Newest
              </Link>
              <Link
                href={`/topics/${slug}?sort=trending`}
                data-active={sort === "trending" ? "true" : undefined}
              >
                Trending
              </Link>
              <Link
                href={`/topics/${slug}?sort=updated`}
                data-active={sort === "updated" ? "true" : undefined}
              >
                Recently updated
              </Link>
              <Link
                href={`/topics/${slug}?sort=top`}
                data-active={sort === "top" ? "true" : undefined}
              >
                Top rated
              </Link>
            </div>
          </div>
        </div>

        {rest.length ? (
          <>
            <ProjectGrid projects={rest} />
            <Pagination
              page={feed.page}
              total={feed.total}
              pageSize={feed.pageSize}
              basePath={`/topics/${slug}`}
              current={current}
              label="projects"
            />
          </>
        ) : featured ? null : (
          <div className="explore-empty">
            <EmptyState
              title="This room is waiting for its first project"
              description={`Nothing has landed in ${topic.name} yet. If this is your corner of the craft, put something on the bench.`}
              actions={
                <>
                  <Link href="/explore" className="btn btn-secondary">
                    Explore other rooms
                  </Link>
                  <Link href="/submit" className="btn btn-primary">
                    Share a project <ArrowRight size={12} />
                  </Link>
                </>
              }
            />
          </div>
        )}

        <div className="action-cluster" style={{ marginTop: 32 }}>
          <Link href="/topics" className="text-link">
            All topics <ArrowRight size={11} />
          </Link>
          <Link
            href={
              topic.category
                ? `/explore?category=${topic.category}`
                : topic.technologies[0]
                  ? `/explore?technology=${encodeURIComponent(topic.technologies[0])}`
                  : "/explore"
            }
            className="text-link"
          >
            Open in Explore <ArrowUpRight size={11} />
          </Link>
        </div>
      </div>
    </div>
  );
}
