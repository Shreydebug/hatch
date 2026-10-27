import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  GitCommit,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { SampleMark, ProjectGrid, SectionHead, StageBadge } from "@/components/ui";
import { AuthorLine } from "@/components/ui";
import { categoryMeta } from "@/lib/constants";
import { formatCount, timeAgo } from "@/lib/format";
import { optionalPageUser } from "@/lib/page-auth";
import {
  getFeaturedProject,
  getHomeStats,
  getTopicsWithCounts,
  listFeed,
} from "@/server/projects";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const viewer = await optionalPageUser();
  const [featured, feed, topics, stats] = await Promise.all([
    getFeaturedProject(viewer),
    listFeed({ mode: "fresh", page: 1 }, viewer),
    getTopicsWithCounts(),
    getHomeStats(),
  ]);

  const fresh = feed.projects
    .filter((project) => project.id !== featured?.id)
    .slice(0, 6);

  return (
    <div className="page">
      <div className="shell">
        <section className="home-hero">
          <div>
            <span className="eyebrow hero-kicker">
              A working community for unfinished work
            </span>
            <h1 className="hero-title">
              <span className="hero-line">Build it.</span>
              <span className="hero-line hero-line-indent">Share it.</span>
              <span className="hero-line">
                <em>Evolve it.</em>
              </span>
            </h1>
          </div>
          <div className="hero-aside">
            <p className="hero-copy">
              HATCH is for the sketch before the launch, the prototype that still
              wobbles, and the <strong>next version</strong> that answers the room.
              Bring work that is still becoming.
            </p>
            <div className="hero-actions">
              <Link href="/submit" className="btn btn-primary">
                Share a project <ArrowRight size={12} />
              </Link>
              <Link href="/explore" className="btn btn-secondary">
                Explore the work
              </Link>
            </div>
            <div className="hero-index">
              <span className="hero-index-line" />
              <span>{formatCount(stats.projects)} projects in the room</span>
            </div>
          </div>
        </section>

        <div className="home-marquee" aria-label="Community principles">
          <span>
            <span className="signal-dot" /> Independent, human-run
          </span>
          <span>Considered feedback over applause</span>
          <span>Iteration history kept intact</span>
          <span>No engagement theatre</span>
          <span>Built for the work in progress</span>
        </div>

        {featured ? (
          <section className="home-featured" aria-labelledby="featured-title">
            <Link
              href={`/project/${featured.slug}`}
              className="featured-visual"
              aria-label={`View ${featured.title}`}
            >
              <span className="featured-tag">
                {featured.feedbackRequested ? "Needs feedback" : "Featured"}
              </span>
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
              <h2 className="featured-title" id="featured-title">
                <Link href={`/project/${featured.slug}`}>{featured.title}</Link>
              </h2>
              <p className="featured-tagline">{featured.tagline}</p>
              <div className="featured-meta">
                <AuthorLine author={featured.author} size="xs" />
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
                <Link
                  href={`/project/${featured.slug}`}
                  className="btn btn-secondary"
                >
                  Experience the work <ArrowUpRight size={12} />
                </Link>
              </div>
            </div>
          </section>
        ) : null}

        <section className="home-feed" aria-labelledby="fresh-title">
          <div className="home-feed-layout">
            <div>
              <SectionHead
                eyebrow="02 / Recent arrivals"
                title={
                  <span id="fresh-title">
                    Fresh from the <em>workshop</em>
                  </span>
                }
                description="New work, honest stages, and builders who are asking for a real look."
                action={
                  <Link href="/explore?mode=fresh" className="text-link">
                    Explore everything <ArrowRight size={11} />
                  </Link>
                }
              />
              {fresh.length ? (
                <ProjectGrid projects={fresh} />
              ) : (
                <div className="empty-state">
                  <h3 className="empty-title">The workshop is quiet</h3>
                  <p className="empty-desc">
                    Be the first to put a project on the bench. A sketch is enough.
                  </p>
                  <div className="empty-actions">
                    <Link href="/submit" className="btn btn-primary">
                      Share a project
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <aside className="home-rail" aria-label="Community context">
              <div className="rail-block">
                <div className="rail-title">Rooms to wander</div>
                <div className="topic-mini-list">
                  {topics.slice(0, 6).map((topic) => (
                    <Link
                      key={topic.slug}
                      href={`/topics/${topic.slug}`}
                      className="topic-mini"
                    >
                      <span>{topic.name}</span>
                      <span className="topic-mini-count">{topic.projectCount}</span>
                    </Link>
                  ))}
                </div>
                <div style={{ marginTop: 12 }}>
                  <Link href="/topics" className="text-link">
                    All topics <ArrowRight size={10} />
                  </Link>
                </div>
              </div>

              <div className="rail-block">
                <div className="rail-title">Why this exists</div>
                <p className="rail-manifesto">
                  A launch is a moment. The interesting part is what happens
                  <em> after</em>: the questions, the fixes, the second attempt.
                  HATCH keeps that trail visible.
                </p>
              </div>

              <div className="rail-block">
                <div className="rail-title">The room, in numbers</div>
                <div className="rail-stats">
                  <div>
                    <div className="rail-stat-value">{formatCount(stats.projects)}</div>
                    <div className="rail-stat-label">Projects</div>
                  </div>
                  <div>
                    <div className="rail-stat-value">{formatCount(stats.builders)}</div>
                    <div className="rail-stat-label">Builders</div>
                  </div>
                  <div>
                    <div className="rail-stat-value">
                      {formatCount(stats.feedbackResolved)}
                    </div>
                    <div className="rail-stat-label">Feedback resolved</div>
                  </div>
                  <div>
                    <div className="rail-stat-value">{formatCount(stats.topics)}</div>
                    <div className="rail-stat-label">Topics</div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </section>

        <section className="home-loop" aria-labelledby="loop-title">
          <div className="loop-grid">
            <div>
              <span className="eyebrow">03 / The loop</span>
              <h2 className="loop-intro-title" id="loop-title">
                Show the work.
                <br />
                Ask a <em>real</em> question.
              </h2>
              <p className="loop-intro-copy">
                No vanity metrics, no growth hacks. A project page is a place to
                explain what you are making, what is uncertain, and what changed.
              </p>
            </div>
            <div className="loop-steps">
              <div className="loop-step">
                <span className="loop-step-number">01</span>
                <div>
                  <h3 className="loop-step-title">Share at the honest stage</h3>
                  <p className="loop-step-copy">
                    Idea, prototype, WIP, beta, shipped. The stage is information,
                    not a ranking. Rough edges are allowed.
                  </p>
                </div>
              </div>
              <div className="loop-step">
                <span className="loop-step-number">02</span>
                <div>
                  <h3 className="loop-step-title">Invite considered feedback</h3>
                  <p className="loop-step-copy">
                    Ask a specific question. Reviewers can vote, comment, and mark a
                    note as helpful. Builders can resolve what they used.
                  </p>
                </div>
              </div>
              <div className="loop-step">
                <span className="loop-step-number">03</span>
                <div>
                  <h3 className="loop-step-title">Publish the next iteration</h3>
                  <p className="loop-step-copy">
                    Each iteration is an immutable snapshot: title, description,
                    media, links, and the feedback it answers. The history stays.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="home-topics" aria-labelledby="topics-title">
          <SectionHead
            eyebrow="04 / Find your people"
            title={
              <span id="topics-title">
                Rooms for every <em>kind</em> of making
              </span>
            }
            description="Follow a thread of work rather than a feed of noise."
            action={
              <Link href="/topics" className="text-link">
                All topics <ArrowRight size={11} />
              </Link>
            }
          />
          <div className="topic-grid">
            {topics.slice(0, 6).map((topic, index) => (
              <Link
                key={topic.slug}
                href={`/topics/${topic.slug}`}
                className="topic-card"
              >
                <span className="topic-card-index">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="topic-card-count">
                  {formatCount(topic.projectCount)} projects
                </span>
                <span className="topic-card-name">{topic.name}</span>
                <span className="topic-card-desc">{topic.description}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="home-cta" aria-labelledby="cta-title">
          <div>
            <span className="eyebrow">Your turn</span>
            <h2 className="home-cta-title" id="cta-title">
              The next version is <em>the point.</em>
            </h2>
          </div>
          <div className="action-cluster">
            <Link href="/signup" className="btn btn-primary btn-lg">
              Create an account <ArrowRight size={13} />
            </Link>
            <Link href="/about" className="btn btn-secondary btn-lg">
              <GitCommit size={13} /> How HATCH works
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
