import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, GitCommit } from "lucide-react";
import { RANKING } from "@/lib/rank";

export const metadata: Metadata = {
  title: "About",
  description:
    "How HATCH works: honest stages, considered feedback, immutable iterations, transparent ranking, and safe previews.",
};

const principles = [
  {
    title: "The stage is information",
    copy: "Idea, prototype, WIP, beta, shipped, archived. A stage describes where the work is, not how much it deserves attention.",
  },
  {
    title: "Feedback is a craft",
    copy: "Ask a specific question. Write a note someone can act on. Mark the notes that helped. Resolve the ones you used.",
  },
  {
    title: "History is the feature",
    copy: "Publishing an iteration creates an immutable snapshot. The title, description, media, and links stay exactly as they were.",
  },
  {
    title: "No engagement theatre",
    copy: "No streaks, no vanity leaderboards, no infinite autoplay. Votes and bookmarks help you find work; they are not a scoreboard of people.",
  },
];

export default function AboutPage() {
  return (
    <div className="page">
      <div className="shell">
        <header className="about-hero">
          <div>
            <span className="eyebrow">The working document</span>
            <h1 className="about-title">
              A commons for work that is <em>still becoming.</em>
            </h1>
          </div>
          <p className="about-lede">
            HATCH is a developer community for sharing, testing, reviewing, and
            iterating on projects. It is built for the honest middle of the process,
            not only the launch day.
          </p>
        </header>

        <div className="about-body">
          <nav className="about-toc" aria-label="About sections">
            <a href="#why">Why this exists</a>
            <a href="#loop">The loop</a>
            <a href="#ranking">Ranking</a>
            <a href="#safety">Safety &amp; uploads</a>
            <a href="#community">Community rules</a>
            <a href="#samples">Sample data</a>
            <a href="#stack">Stack</a>
          </nav>

          <div className="about-content">
            <section className="about-section" id="why">
              <h2>Why this exists</h2>
              <p>
                Most project communities are optimised for the moment after launch:
                the announcement, the upvotes, the brief spike of attention. But the
                interesting part of building is usually what happens next — the
                question that reframes the problem, the fix that changes the
                interaction, the second attempt that finally works.
              </p>
              <p>
                HATCH keeps that trail visible. A project is a living thing with a
                current state and a history of published states. Anyone can read the
                current work, the feedback it attracted, and the iteration that
                answered it.
              </p>
              <p>
                The community is deliberately small in its gestures: a considered
                note, a helpful mark, a resolved thread. Nothing here is designed to
                make you feel productive while you are not building.
              </p>

              <div className="about-principles">
                {principles.map((principle) => (
                  <div className="about-principle" key={principle.title}>
                    <div className="about-principle-title">{principle.title}</div>
                    <p className="about-principle-copy">{principle.copy}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="about-section" id="loop">
              <h2>The loop</h2>
              <h3>1. Share at the honest stage</h3>
              <p>
                Choose the stage that describes the work as it is. An idea does not
                need a build. A prototype does not need polish. A shipped project can
                still be iterated. You can publish a draft privately first and make it
                public when it is ready.
              </p>
              <h3>2. Ask for a real question</h3>
              <p>
                If you want feedback, say what kind. “Is the onboarding clear?” is
                useful. “Thoughts?” is not. Reviewers can vote on projects and
                comments, reply in threads, and mark a note as helpful. Builders can
                mark feedback resolved when they have used it.
              </p>
              <h3>3. Publish the next iteration</h3>
              <p>
                “Publish iteration” captures an immutable snapshot of the current
                project: title, tagline, description, stage, media, links, and preview
                settings. You can link the feedback the iteration addresses. The
                snapshot appears in the history and remains readable forever, even
                after the current project changes again.
              </p>
              <div className="notice">
                <GitCommit size={14} />
                <span>
                  Editing a project updates its current state. Only “Publish
                  iteration” creates history. This separation is intentional.
                </span>
              </div>
            </section>

            <section className="about-section" id="ranking">
              <h2>Transparent ranking</h2>
              <p>
                Discovery uses a small, readable scoring model. There is no machine
                learning, no hidden quality score, and no paid placement. Trending
                and “For You” share the same weights; “For You” adds a capped boost
                for your interests and the people you follow.
              </p>
              <table className="ranking-table">
                <thead>
                  <tr>
                    <th>Signal</th>
                    <th>Weight</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Freshness</td>
                    <td>{RANKING.freshnessWeight}</td>
                    <td>Half-life {RANKING.freshnessHalfLifeHours}h</td>
                  </tr>
                  <tr>
                    <td>Votes</td>
                    <td>{RANKING.voteWeight}</td>
                    <td>Logarithmic, so 10× votes ≠ 10× score</td>
                  </tr>
                  <tr>
                    <td>Comments</td>
                    <td>{RANKING.commentWeight}</td>
                    <td>Logarithmic</td>
                  </tr>
                  <tr>
                    <td>Bookmarks</td>
                    <td>{RANKING.bookmarkWeight}</td>
                    <td>Logarithmic</td>
                  </tr>
                  <tr>
                    <td>Helpful notes</td>
                    <td>{RANKING.helpfulWeight}</td>
                    <td>Logarithmic</td>
                  </tr>
                  <tr>
                    <td>Resolved feedback</td>
                    <td>{RANKING.resolvedWeight}</td>
                    <td>Logarithmic</td>
                  </tr>
                  <tr>
                    <td>Recent votes</td>
                    <td>{RANKING.recentVoteWeight}</td>
                    <td>Last 7 days only</td>
                  </tr>
                  <tr>
                    <td>New-work boost</td>
                    <td>+{RANKING.discoveryBoost}</td>
                    <td>
                      First {RANKING.discoveryWindowDays} days, under{" "}
                      {RANKING.discoveryVoteCeiling} votes
                    </td>
                  </tr>
                  <tr>
                    <td>Interest match</td>
                    <td>+{RANKING.interestBoost} each</td>
                    <td>Capped at +{RANKING.interestCap}</td>
                  </tr>
                  <tr>
                    <td>Following</td>
                    <td>+{RANKING.followBoost}</td>
                    <td>For You only</td>
                  </tr>
                </tbody>
              </table>
              <p>
                Results are diversified so a single maker cannot occupy more than{" "}
                {RANKING.maxPerCreatorPerPage} slots on a page. The overflow is
                appended later; nothing is removed. The same constants are used by
                the feed and published in the repository.
              </p>
            </section>

            <section className="about-section" id="safety">
              <h2>Safety, previews, and uploads</h2>
              <h3>Uploads</h3>
              <p>
                Images and video are limited by type and size. The server verifies
                magic bytes, not just the browser-supplied MIME type, and images are
                decoded and re-encoded with sharp. SVG uploads are not accepted as
                project media. Files are stored under generated keys, never under
                user-supplied paths, and media is served with an explicit content
                type and attachment disposition where appropriate.
              </p>
              <h3>Hosted demos</h3>
              <p>
                A hosted demo is loaded only after an explicit click. It runs in a
                sandboxed iframe without same-origin access. If the host forbids
                framing, the page shows a clear failure state and always keeps an
                external link available. HATCH does not pretend a blocked frame is a
                working preview.
              </p>
              <h3>Runnable code</h3>
              <p>
                Runnable execution is not enabled on this deployment. The project
                editor labels it honestly as unavailable rather than simulating a
                terminal or executing arbitrary code. The project page displays a
                notice when an older project selected that mode.
              </p>
              <h3>Accounts</h3>
              <p>
                Passwords are hashed with scrypt and per-user salts. Session tokens
                are random, stored only as SHA-256 hashes, delivered in httpOnly
                SameSite=Lax cookies, and expire after 30 days. State-changing API
                requests require a same-origin request. Authorization is enforced on
                the server for every project, comment, vote, bookmark, follow, and
                moderation action.
              </p>
            </section>

            <section className="about-section" id="community">
              <h2>Community rules</h2>
              <p>
                Be specific, be kind, and review the work rather than the person.
                Harassment, hate, spam, malware, copyright violations, and deceptive
                previews are not welcome. Use the report control on a project,
                comment, or profile; reports go to a human moderator.
              </p>
              <p>
                Moderators can hide content, suspend accounts, restore visibility,
                and archive projects. Every moderation action is recorded in an audit
                log with the moderator, target, note, and time. Suspended accounts
                have their sessions revoked immediately.
              </p>
              <p>
                You can make your profile private. Private profiles and their work are
                visible only to you and to moderators. Unlisted projects are readable
                by link but do not appear in public feeds.
              </p>
            </section>

            <section className="about-section" id="samples">
              <h2>Sample data</h2>
              <p>
                The development seed creates clearly labelled sample builders,
                projects, comments, votes, bookmarks, follows, notifications, and
                reports. Every sample project and account carries an{" "}
                <span className="mono">isSample</span> flag and a visible “Sample”
                mark. Sample content is not created in production, and the seed script
                refuses to run when{" "}
                <span className="mono">NODE_ENV=production</span>.
              </p>
              <p>
                Sample cover art is generated locally as SVG files under{" "}
                <span className="mono">/public/samples</span> and is served directly;
                it is not presented as user-uploaded work.
              </p>
            </section>

            <section className="about-section" id="stack">
              <h2>Stack &amp; source</h2>
              <p>
                HATCH is a Next.js App Router application written in strict
                TypeScript, with React, MongoDB, Zod, Tailwind CSS, Lucide icons, and
                sharp. The visual system is monochrome editorial: Geist Sans and Mono,
                a serif italic accent, hairline rules, and colour reserved for project
                work.
              </p>
              <p>
                Setup, environment variables, the ranking constants, and the seed
                workflow are documented in the repository README. If you are running
                this locally, the demo accounts are listed on the sign-in page in
                development only.
              </p>
              <div className="action-cluster" style={{ marginTop: 18 }}>
                <Link href="/submit" className="btn btn-primary">
                  Share a project <ArrowRight size={12} />
                </Link>
                <Link href="/explore" className="btn btn-secondary">
                  Explore the work
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
