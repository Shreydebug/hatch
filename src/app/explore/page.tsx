import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  LayoutGrid,
  Rows3,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { EmptyState, Pagination, ProjectGrid } from "@/components/ui";
import {
  CATEGORIES,
  FEED_MODES,
  STAGES,
  TECH_SUGGESTIONS,
  type Category,
  type FeedMode,
  type Stage,
} from "@/lib/constants";
import { formatCount } from "@/lib/format";
import { optionalPageUser } from "@/lib/page-auth";
import {
  buildQuery,
  firstParam,
  searchParamsToObject,
  type SearchParams,
} from "@/lib/query";
import { getCategoryCounts, listFeed } from "@/server/projects";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explore",
  description:
    "Browse work in progress, prototypes, shipped projects, and the iterations that followed. Filter by stage, category, technology, and feedback request.",
};

const SORTS = [
  { value: "fresh", label: "Newest" },
  { value: "trending", label: "Trending" },
  { value: "updated", label: "Recently updated" },
  { value: "top", label: "Top rated" },
] as const;

function validMode(value: string | undefined): FeedMode {
  return FEED_MODES.some((mode) => mode.value === value)
    ? (value as FeedMode)
    : "fresh";
}

function validCategory(value: string | undefined): Category | undefined {
  return CATEGORIES.some((category) => category.value === value)
    ? (value as Category)
    : undefined;
}

function validStage(value: string | undefined): Stage | undefined {
  return STAGES.some((stage) => stage.value === value)
    ? (value as Stage)
    : undefined;
}

function validSort(value: string | undefined): (typeof SORTS)[number]["value"] {
  return SORTS.some((sort) => sort.value === value)
    ? (value as (typeof SORTS)[number]["value"])
    : "fresh";
}

function validWindow(value: string | undefined): number | undefined {
  if (value === "week") return 7;
  if (value === "month") return 30;
  return undefined;
}

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const viewer = await optionalPageUser();
  const rawMode = firstParam(params.mode);
  const rawCategory = firstParam(params.category);
  const rawStage = firstParam(params.stage);
  const rawSort = firstParam(params.sort);
  const rawWindow = firstParam(params.window);
  const rawView = firstParam(params.view);
  const q = firstParam(params.q)?.trim().slice(0, 100) || undefined;
  const technology = firstParam(params.technology)?.trim().slice(0, 40) || undefined;
  const mode = validMode(rawMode);
  const category = validCategory(rawCategory);
  const stage = validStage(rawStage);
  const sort = q ? (rawSort === "relevance" ? "relevance" : validSort(rawSort)) : validSort(rawSort);
  const view = rawView === "list" ? "list" : "grid";
  const updatedWithinDays = validWindow(rawWindow);
  const page = Math.max(1, Math.min(100, Number(firstParam(params.page) ?? 1) || 1));

  const [feed, categoryCounts] = await Promise.all([
    listFeed(
      {
        mode,
        page,
        q,
        category,
        technology,
        stage,
        feedbackOnly: mode === "feedback",
        updatedWithinDays,
        sort,
        view,
      },
      viewer,
    ),
    getCategoryCounts(),
  ]);

  const current = searchParamsToObject(params);
  const modeMeta = FEED_MODES.find((item) => item.value === mode)!;
  const activeFilters: { label: string; href: string }[] = [];
  if (q) activeFilters.push({ label: `“${q}”`, href: `/explore${buildQuery(current, { q: null, page: null })}` });
  if (category) {
    activeFilters.push({
      label: CATEGORIES.find((item) => item.value === category)?.label ?? category,
      href: `/explore${buildQuery(current, { category: null, page: null })}`,
    });
  }
  if (stage) {
    activeFilters.push({
      label: STAGES.find((item) => item.value === stage)?.label ?? stage,
      href: `/explore${buildQuery(current, { stage: null, page: null })}`,
    });
  }
  if (technology) {
    activeFilters.push({
      label: technology,
      href: `/explore${buildQuery(current, { technology: null, page: null })}`,
    });
  }
  if (updatedWithinDays) {
    activeFilters.push({
      label: updatedWithinDays === 7 ? "This week" : "This month",
      href: `/explore${buildQuery(current, { window: null, page: null })}`,
    });
  }

  return (
    <div className="page">
      <div className="shell">
        <header className="explore-head">
          <div>
            <span className="eyebrow">The open call</span>
            <h1 className="explore-title">
              Work in <em>progress.</em>
            </h1>
          </div>
          <p className="explore-aside">
            Every stage belongs here. Browse by the question a project is asking,
            not just by how finished it looks.
          </p>
        </header>

        <div className="feed-tabs" role="tablist" aria-label="Feed mode">
          {FEED_MODES.map((item) => (
            <Link
              key={item.value}
              href={`/explore${buildQuery(current, { mode: item.value, page: null })}`}
              className="feed-tab"
              data-active={mode === item.value ? "true" : undefined}
              role="tab"
              aria-selected={mode === item.value}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="explore-layout">
          <aside className="explore-rail" aria-label="Explore filters">
            <div className="rail-subhead">Categories</div>
            <nav className="rail-nav">
              <Link
                href={`/explore${buildQuery(current, { category: null, page: null })}`}
                data-active={!category ? "true" : undefined}
              >
                <span>All work</span>
                <span className="rail-nav-count">
                  {categoryCounts.reduce((sum, entry) => sum + entry.count, 0)}
                </span>
              </Link>
              {categoryCounts.map((entry) => (
                <Link
                  key={entry.category}
                  href={`/explore${buildQuery(current, {
                    category: entry.category,
                    page: null,
                  })}`}
                  data-active={category === entry.category ? "true" : undefined}
                >
                  <span>{entry.label}</span>
                  <span className="rail-nav-count">{entry.count}</span>
                </Link>
              ))}
            </nav>

            <div className="rail-subhead">Technologies</div>
            <div className="filter-chip-row">
              {TECH_SUGGESTIONS.slice(0, 12).map((item) => (
                <Link
                  key={item}
                  href={`/explore${buildQuery(current, {
                    technology: item,
                    page: null,
                  })}`}
                  className="filter-chip"
                  data-active={
                    technology?.toLowerCase() === item.toLowerCase()
                      ? "true"
                      : undefined
                  }
                >
                  {item}
                </Link>
              ))}
            </div>

            <div className="rail-subhead">Working definition</div>
            <p className="rail-manifesto">
              <em>{modeMeta.label}.</em> {modeMeta.description}
            </p>
          </aside>

          <div className="explore-main">
            <form className="filter-panel" action="/explore" method="get">
              <input type="hidden" name="mode" value={mode} />
              <input type="hidden" name="view" value={view} />
              {sort !== "fresh" ? <input type="hidden" name="sort" value={sort} /> : null}
              <div className="filter-form">
                <div className="filter-search">
                  <Search size={13} className="filter-search-icon" />
                  <label className="sr-only" htmlFor="explore-q">
                    Search projects
                  </label>
                  <input
                    id="explore-q"
                    className="input"
                    name="q"
                    defaultValue={q ?? ""}
                    placeholder="Search titles, descriptions, makers…"
                    maxLength={100}
                  />
                </div>
                <label className="sr-only" htmlFor="explore-category">
                  Category
                </label>
                <select
                  id="explore-category"
                  className="select filter-select"
                  name="category"
                  defaultValue={category ?? ""}
                >
                  <option value="">All categories</option>
                  {CATEGORIES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <label className="sr-only" htmlFor="explore-stage">
                  Stage
                </label>
                <select
                  id="explore-stage"
                  className="select filter-select"
                  name="stage"
                  defaultValue={stage ?? ""}
                >
                  <option value="">Any stage</option>
                  {STAGES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <label className="sr-only" htmlFor="explore-window">
                  Last updated
                </label>
                <select
                  id="explore-window"
                  className="select filter-select"
                  name="window"
                  defaultValue={
                    updatedWithinDays === 7
                      ? "week"
                      : updatedWithinDays === 30
                        ? "month"
                        : ""
                  }
                >
                  <option value="">Any time</option>
                  <option value="week">Updated this week</option>
                  <option value="month">Updated this month</option>
                </select>
                <button type="submit" className="btn btn-primary filter-submit">
                  <SlidersHorizontal size={12} /> Apply
                </button>
                <Link href="/explore" className="filter-reset">
                  Reset
                </Link>
              </div>
              {activeFilters.length ? (
                <div className="filter-chip-row">
                  {activeFilters.map((filter) => (
                    <Link key={filter.label} href={filter.href} className="filter-chip">
                      {filter.label} <X size={9} className="filter-chip-x" />
                    </Link>
                  ))}
                </div>
              ) : null}
            </form>

            {mode === "following" && !viewer ? (
              <div className="notice" data-tone="warning" style={{ marginTop: 16 }}>
                <span>
                  <Link href="/login?next=%2Fexplore%3Fmode%3Dfollowing" className="inline-link">
                    Sign in
                  </Link>{" "}
                  to see new work from the builders you follow.
                </span>
              </div>
            ) : null}

            <div className="result-bar">
              <span>
                {formatCount(feed.total)} {feed.total === 1 ? "project" : "projects"}
                {q ? ` for “${q}”` : ""}
              </span>
              <div className="feed-toolbar-right">
                <div className="result-sort">
                  {q ? (
                    <Link
                      href={`/explore${buildQuery(current, { sort: "relevance", page: null })}`}
                      data-active={sort === "relevance" ? "true" : undefined}
                    >
                      Relevance
                    </Link>
                  ) : null}
                  {SORTS.map((item) => (
                    <Link
                      key={item.value}
                      href={`/explore${buildQuery(current, {
                        sort: item.value,
                        page: null,
                      })}`}
                      data-active={sort === item.value ? "true" : undefined}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
                <div className="view-toggle" aria-label="Result layout">
                  <Link
                    href={`/explore${buildQuery(current, { view: "grid" })}`}
                    data-active={view === "grid" ? "true" : undefined}
                    aria-label="Grid view"
                  >
                    <LayoutGrid size={12} />
                  </Link>
                  <Link
                    href={`/explore${buildQuery(current, { view: "list" })}`}
                    data-active={view === "list" ? "true" : undefined}
                    aria-label="List view"
                  >
                    <Rows3 size={12} />
                  </Link>
                </div>
              </div>
            </div>

            {feed.projects.length ? (
              <>
                <ProjectGrid projects={feed.projects} view={view} />
                <Pagination
                  page={feed.page}
                  total={feed.total}
                  pageSize={feed.pageSize}
                  basePath="/explore"
                  current={current}
                  label="projects"
                />
              </>
            ) : (
              <div className="explore-empty">
                <EmptyState
                  title="Nothing on this bench yet"
                  description="Try a wider filter, a different stage, or clear the search. New work arrives constantly."
                  actions={
                    <>
                      <Link href="/explore" className="btn btn-secondary">
                        Clear filters
                      </Link>
                      <Link href="/submit" className="btn btn-primary">
                        Share a project <ArrowRight size={12} />
                      </Link>
                    </>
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
