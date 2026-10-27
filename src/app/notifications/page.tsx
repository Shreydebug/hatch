import type { Metadata } from "next";
import Link from "next/link";
import {
  AtSign,
  CheckCircle2,
  GitCommit,
  MessageSquare,
  Reply,
  ShieldAlert,
  Sparkles,
  ThumbsUp,
  UserPlus,
} from "lucide-react";
import {
  MarkAllReadButton,
  NotificationLink,
} from "@/components/notification-actions";
import { EmptyState, Pagination, TimeAgo } from "@/components/ui";
import { requirePageUser } from "@/lib/page-auth";
import { firstParam, searchParamsToObject, type SearchParams } from "@/lib/query";
import type { NotificationType } from "@/lib/types";
import { ObjectId } from "mongodb";
import { listNotifications } from "@/server/notifications";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Replies, mentions, helpful marks, resolved feedback, and moderation notices.",
};

function NotificationIcon({ type }: { type: NotificationType }) {
  const size = 13;
  switch (type) {
    case "comment":
      return <MessageSquare size={size} />;
    case "reply":
      return <Reply size={size} />;
    case "mention":
      return <AtSign size={size} />;
    case "follow":
      return <UserPlus size={size} />;
    case "helpful":
      return <ThumbsUp size={size} />;
    case "resolved":
      return <CheckCircle2 size={size} />;
    case "moderation":
      return <ShieldAlert size={size} />;
    case "iteration":
      return <GitCommit size={size} />;
    case "milestone":
      return <Sparkles size={size} />;
    default:
      return <Sparkles size={size} />;
  }
}

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requirePageUser("/notifications");
  const params = await searchParams;
  const unreadOnly = firstParam(params.filter) === "unread";
  const page = Math.max(1, Math.min(100, Number(firstParam(params.page) ?? 1) || 1));
  const result = await listNotifications(new ObjectId(user.id), {
    page,
    unreadOnly,
  });
  const current = searchParamsToObject(params);

  return (
    <div className="page">
      <div className="shell">
        <header className="saved-head">
          <div>
            <span className="eyebrow">The inbox</span>
            <h1 className="saved-title">
              Signals from the <em>room.</em>
            </h1>
          </div>
          <MarkAllReadButton unread={result.unread} />
        </header>

        <div className="feed-tabs" role="tablist" aria-label="Notification filter">
          <Link
            href="/notifications"
            className="feed-tab"
            data-active={!unreadOnly ? "true" : undefined}
            role="tab"
            aria-selected={!unreadOnly}
          >
            All
          </Link>
          <Link
            href="/notifications?filter=unread"
            className="feed-tab"
            data-active={unreadOnly ? "true" : undefined}
            role="tab"
            aria-selected={unreadOnly}
          >
            Unread
            {result.unread ? <span className="feed-tab-count">{result.unread}</span> : null}
          </Link>
        </div>

        {result.notifications.length ? (
          <>
            <div className="notifications-list">
              {result.notifications.map((notification) => {
                const unread = !notification.readAt;
                return (
                  <div
                    className="notification-item"
                    data-unread={unread ? "true" : undefined}
                    key={notification.id}
                  >
                    <span className="notification-icon">
                      <NotificationIcon type={notification.type} />
                    </span>
                    <div className="notification-content">
                      <div className="notification-message">
                        <NotificationLink
                          id={notification.id}
                          href={notification.href}
                          unread={unread}
                        >
                          {notification.message}
                        </NotificationLink>
                      </div>
                      <div className="notification-meta">
                        <span>{notification.type}</span>
                        <span className="divider-dot" />
                        <TimeAgo value={notification.createdAt} />
                        {notification.actor ? (
                          <>
                            <span className="divider-dot" />
                            <Link
                              href={`/u/${notification.actor.username}`}
                              className="inline-link"
                            >
                              @{notification.actor.username}
                            </Link>
                          </>
                        ) : null}
                        {unread ? (
                          <>
                            <span className="divider-dot" />
                            <span>Unread</span>
                          </>
                        ) : null}
                      </div>
                    </div>
                    {unread ? (
                      <span className="notification-unread-dot" aria-label="Unread" />
                    ) : null}
                  </div>
                );
              })}
            </div>
            <Pagination
              page={page}
              total={result.total}
              pageSize={20}
              basePath="/notifications"
              current={current}
              label="notifications"
            />
          </>
        ) : (
          <div style={{ marginTop: 24 }}>
            <EmptyState
              title={unreadOnly ? "Nothing unread" : "The inbox is quiet"}
              description={
                unreadOnly
                  ? "You are caught up. New replies, mentions, and resolved feedback will appear here."
                  : "When someone replies, mentions you, marks your note helpful, or links your feedback to an iteration, it lands here."
              }
              actions={
                <>
                  <Link href="/explore" className="btn btn-secondary">
                    Explore the work
                  </Link>
                  <Link href="/studio" className="btn btn-primary">
                    Go to your studio
                  </Link>
                </>
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
