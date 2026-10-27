import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  ExternalLink,
  Lock,
  MapPin,
  Pencil,
  ShieldAlert,
} from "lucide-react";
import { Avatar } from "@/components/avatar";
import { FollowButton } from "@/components/follow-button";
import { ReportButton } from "@/components/report-button";
import {
  EmptyState,
  Pagination,
  ProjectGrid,
  SampleMark,
  SectionHead,
  TimeAgo,
} from "@/components/ui";
import { formatCount, truncate } from "@/lib/format";
import { optionalPageUser } from "@/lib/page-auth";
import { firstParam, type SearchParams } from "@/lib/query";
import { getProfile, getUserByUsername } from "@/server/users";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ username: string }>;
  searchParams: Promise<SearchParams>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { username } = await params;
  const user = await getUserByUsername(username);
  if (!user) return { title: "Profile not found" };
  return {
    title: `${user.displayName} (@${user.username})`,
    description: user.bio || `Work by ${user.displayName} on HATCH.`,
  };
}

export default async function ProfilePage({ params, searchParams }: PageProps) {
  const [{ username }, query, viewer] = await Promise.all([
    params,
    searchParams,
    optionalPageUser(),
  ]);
  const page = Math.max(1, Math.min(100, Number(firstParam(query.page) ?? 1) || 1));
  const profile = await getProfile(username, viewer, page);
  if (!profile) notFound();

  const { user, stats } = profile;
  const viewerId = viewer?.id;
  const isSelf = profile.viewerIsSelf;

  return (
    <div className="page">
      <div className="shell">
        <header className="profile-head">
          <div className="profile-identity">
            <Avatar
              name={user.displayName}
              src={user.avatarUrl}
              size="hero"
              sample={user.isSample}
            />
            <div className="profile-main">
              <div className="profile-name-row">
                <h1 className="profile-name">{user.displayName}</h1>
                {user.isSample ? <SampleMark label="Sample builder" /> : null}
              </div>
              <div className="profile-handle">@{user.username}</div>
              {user.bio ? <p className="profile-bio">{user.bio}</p> : null}

              <div className="profile-details">
                {user.location ? (
                  <span className="icon-text">
                    <MapPin size={11} /> {user.location}
                  </span>
                ) : null}
                {user.website ? (
                  <a
                    href={user.website}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="icon-text"
                  >
                    <ExternalLink size={11} />
                    {user.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                  </a>
                ) : null}
                <span className="icon-text">
                  <CalendarDays size={11} /> Joined{" "}
                  {new Date(user.createdAt).toLocaleDateString(undefined, {
                    month: "long",
                    year: "numeric",
                  })}
                </span>
                {user.profileVisibility === "private" ? (
                  <span className="icon-text">
                    <Lock size={11} /> Private profile
                  </span>
                ) : null}
              </div>

              {profile.badges.length ? (
                <div className="badge-row" aria-label="Builder badges">
                  {profile.badges.map((badge) => (
                    <span className="badge" key={badge.label} title={badge.description}>
                      {badge.label}
                    </span>
                  ))}
                </div>
              ) : null}

              <div className="profile-stats">
                <div>
                  <div className="profile-stat-value">{formatCount(stats.projects)}</div>
                  <div className="profile-stat-label">Published</div>
                </div>
                <div>
                  <div className="profile-stat-value">{formatCount(stats.votesReceived)}</div>
                  <div className="profile-stat-label">Votes received</div>
                </div>
                <div>
                  <div className="profile-stat-value">{formatCount(stats.helpfulReviews)}</div>
                  <div className="profile-stat-label">Helpful notes</div>
                </div>
                <div>
                  <div className="profile-stat-value">
                    {formatCount(stats.resolvedFeedback)}
                  </div>
                  <div className="profile-stat-label">Feedback resolved</div>
                </div>
                <div>
                  <div className="profile-stat-value">{formatCount(stats.followers)}</div>
                  <div className="profile-stat-label">Followers</div>
                </div>
                <div>
                  <div className="profile-stat-value">{formatCount(stats.following)}</div>
                  <div className="profile-stat-label">Following</div>
                </div>
              </div>
            </div>
          </div>

          <div className="profile-actions">
            {isSelf ? (
              <>
                <Link href="/settings" className="btn btn-primary">
                  <Pencil size={12} /> Edit profile
                </Link>
                <Link href="/studio" className="btn btn-secondary">
                  Your studio <ArrowRight size={12} />
                </Link>
              </>
            ) : (
              <>
                <FollowButton
                  userId={user.id}
                  initialFollowing={profile.viewerIsFollowing}
                  initialCount={user.followerCount}
                  signedIn={Boolean(viewer)}
                />
                {viewer ? (
                  <ReportButton
                    targetType="user"
                    targetId={user.id}
                    targetLabel={`@${user.username}`}
                    signedIn
                    variant="text"
                  />
                ) : null}
              </>
            )}
          </div>
        </header>

        {profile.isPrivate ? (
          <div className="private-panel">
            <Lock size={22} style={{ margin: "0 auto 14px" }} />
            <h2 className="empty-title">This profile is private</h2>
            <p className="empty-desc" style={{ marginInline: "auto" }}>
              {user.displayName} has chosen to keep their work out of public view.
              Their profile and projects are only visible to them and to moderators.
            </p>
            <div className="empty-actions" style={{ justifyContent: "center" }}>
              <Link href="/explore" className="btn btn-secondary">
                Explore public work
              </Link>
            </div>
          </div>
        ) : (
          <div className="profile-body">
            <div className="profile-content">
              <div className="profile-section-head">
                <h2 className="profile-section-title">Published work</h2>
                <span className="mono" style={{ color: "var(--muted)" }}>
                  {formatCount(profile.projectsTotal)} projects
                </span>
              </div>
              {profile.projects.length ? (
                <>
                  <div style={{ marginTop: 20 }}>
                    <ProjectGrid projects={profile.projects} />
                  </div>
                  <Pagination
                    page={page}
                    total={profile.projectsTotal}
                    pageSize={12}
                    basePath={`/u/${user.username}`}
                    current={{ page: String(page) }}
                    label="projects"
                  />
                </>
              ) : (
                <div style={{ marginTop: 20 }}>
                  <EmptyState
                    title={isSelf ? "Your first project is waiting" : "No published work yet"}
                    description={
                      isSelf
                        ? "A sketch, a prototype, a question — the room is open. Share what you are making."
                        : `${user.displayName} has not published a project yet. Check back after the next iteration.`
                    }
                    actions={
                      isSelf ? (
                        <Link href="/submit" className="btn btn-primary">
                          Share a project <ArrowRight size={12} />
                        </Link>
                      ) : (
                        <Link href="/explore" className="btn btn-secondary">
                          Explore other work
                        </Link>
                      )
                    }
                  />
                </div>
              )}
            </div>

            <aside className="profile-rail">
              <section className="panel">
                <div className="panel-head">
                  <h2 className="panel-title">Helpful notes</h2>
                  <span className="mono" style={{ color: "var(--muted)", fontSize: 8 }}>
                    {formatCount(stats.helpfulReviews)}
                  </span>
                </div>
                <div className="panel-body">
                  {profile.helpfulComments.length ? (
                    <div className="feedback-list">
                      {profile.helpfulComments.map((comment) => (
                        <div className="feedback-item" key={comment.id}>
                          <p className="feedback-quote">{truncate(comment.body, 240)}</p>
                          <div className="feedback-context">
                            <Link
                              href={`/project/${comment.project.slug}#comment-${comment.id}`}
                              className="inline-link"
                            >
                              {comment.project.title}
                            </Link>
                            <span className="divider-dot" />
                            <TimeAgo value={comment.createdAt} />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="side-note">
                      No feedback has been marked helpful yet. Considered notes earn
                      that signal over time.
                    </p>
                  )}
                </div>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <h2 className="panel-title">Recent activity</h2>
                </div>
                <div className="panel-body">
                  {profile.activity.length ? (
                    <div className="feedback-list">
                      {profile.activity.map((comment) => (
                        <div className="feedback-item" key={comment.id}>
                          <p className="feedback-quote">{truncate(comment.body, 180)}</p>
                          <div className="feedback-context">
                            <Link
                              href={`/project/${comment.project.slug}#comment-${comment.id}`}
                              className="inline-link"
                            >
                              {comment.project.title}
                            </Link>
                            <span className="divider-dot" />
                            <TimeAgo value={comment.createdAt} />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="side-note">
                      Comments and reviews will appear here as this builder joins the
                      conversation.
                    </p>
                  )}
                </div>
              </section>

              <section className="panel">
                <div className="panel-body">
                  <p className="side-note">
                    HATCH profiles are built from what someone has shared, not from a
                    follower score. Badges describe a trail of work.
                  </p>
                  {viewer && viewerId !== user.id ? (
                    <div style={{ marginTop: 12 }}>
                      <ReportButton
                        targetType="user"
                        targetId={user.id}
                        targetLabel={`@${user.username}`}
                        signedIn
                        variant="text"
                      />
                    </div>
                  ) : null}
                </div>
              </section>
            </aside>
          </div>
        )}

        {!profile.isPrivate && profile.helpfulComments.length === 0 && profile.activity.length === 0 ? (
          <div className="notice" style={{ marginTop: 30 }}>
            <ShieldAlert size={14} />
            <span>
              Profiles are assembled from public work and public notes. Private
              projects never appear in this view.
            </span>
          </div>
        ) : null}

        {profile.projectsTotal > 12 ? (
          <SectionHead
            eyebrow="The full shelf"
            title={
              <>
                More from <em>{user.displayName.split(" ")[0]}</em>
              </>
            }
            action={
              <Link href={`/explore?username=${user.username}`} className="text-link">
                Browse every project <ArrowRight size={11} />
              </Link>
            }
          />
        ) : null}
      </div>
    </div>
  );
}
