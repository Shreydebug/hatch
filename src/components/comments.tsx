"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  CornerDownRight,
  Loader2,
  MessageSquare,
  Pencil,
  Send,
  Trash2,
} from "lucide-react";
import { Avatar } from "@/components/avatar";
import { SampleMark } from "@/components/ui";
import { VoteControl } from "@/components/vote-control";
import { useToast } from "@/components/providers";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { formatCount, timeAgo } from "@/lib/format";
import type { CommentPage, CommentView } from "@/lib/types";

type Sort = "best" | "newest" | "oldest";

const SORTS: { value: Sort; label: string }[] = [
  { value: "best", label: "Best" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
];

function commentBody(body: string) {
  return body
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((paragraph, index) => (
      <p key={index}>
        {paragraph.split("\n").map((line, lineIndex, lines) => (
          <span key={lineIndex}>
            {line}
            {lineIndex < lines.length - 1 ? <br /> : null}
          </span>
        ))}
      </p>
    ));
}

function CommentItem({
  comment,
  signedIn,
  onReply,
  onReload,
}: {
  comment: CommentView;
  signedIn: boolean;
  onReply: (comment: CommentView, body: string) => Promise<boolean>;
  onReload: () => Promise<void>;
}) {
  const { toast } = useToast();
  const [replying, setReplying] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [editDraft, setEditDraft] = useState(comment.body);
  const [pending, setPending] = useState(false);
  const [deleted, setDeleted] = useState(comment.status !== "active");
  const [helpfulCount, setHelpfulCount] = useState(comment.helpfulCount);
  const [foundHelpful, setFoundHelpful] = useState(comment.viewerFoundHelpful);
  const [resolved, setResolved] = useState(comment.resolved);
  const [body, setBody] = useState(comment.body);

  async function submitReply(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.trim() || pending) return;
    setPending(true);
    const ok = await onReply(comment, draft.trim());
    if (ok) {
      setDraft("");
      setReplying(false);
    }
    setPending(false);
  }

  async function saveEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!editDraft.trim() || pending) return;
    setPending(true);
    try {
      const result = await apiRequest<{ comment: CommentView }>(
        `/api/comments/${comment.id}`,
        { method: "PATCH", body: { body: editDraft.trim() } },
      );
      setBody(result.comment.body);
      setEditing(false);
      toast({ title: "Comment updated", tone: "success" });
      await onReload();
    } catch (error) {
      toast({ title: "Could not update comment", message: errorMessage(error), tone: "error" });
    } finally {
      setPending(false);
    }
  }

  async function remove() {
    if (pending) return;
    if (!window.confirm("Delete this comment? Replies will remain in the thread.")) return;
    setPending(true);
    try {
      await apiRequest<{ deleted: boolean }>(`/api/comments/${comment.id}`, {
        method: "DELETE",
      });
      setDeleted(true);
      setBody("");
      toast({ title: "Comment deleted", tone: "success" });
      await onReload();
    } catch (error) {
      toast({ title: "Could not delete comment", message: errorMessage(error), tone: "error" });
    } finally {
      setPending(false);
    }
  }

  async function toggleHelpful() {
    if (pending) return;
    setPending(true);
    try {
      const result = await apiRequest<{ helpful: boolean; helpfulCount: number }>(
        `/api/comments/${comment.id}/helpful`,
        { method: foundHelpful ? "DELETE" : "PUT" },
      );
      setFoundHelpful(result.helpful);
      setHelpfulCount(result.helpfulCount);
      toast({
        title: result.helpful ? "Marked as helpful" : "Helpful mark removed",
        tone: "success",
      });
    } catch (error) {
      toast({ title: "Could not update feedback", message: errorMessage(error), tone: "error" });
    } finally {
      setPending(false);
    }
  }

  async function toggleResolved() {
    if (pending) return;
    setPending(true);
    try {
      const result = await apiRequest<{ resolved: boolean }>(
        `/api/comments/${comment.id}/resolve`,
        { method: resolved ? "DELETE" : "PUT" },
      );
      setResolved(result.resolved);
      toast({
        title: result.resolved ? "Feedback resolved" : "Feedback reopened",
        tone: "success",
      });
    } catch (error) {
      toast({ title: "Could not update feedback", message: errorMessage(error), tone: "error" });
    } finally {
      setPending(false);
    }
  }

  if (deleted) {
    return (
      <article className="comment" data-depth={comment.depth} id={`comment-${comment.id}`}>
        <div className="comment-head">
          <div className="comment-author">
            <span className="comment-author-name">Deleted comment</span>
          </div>
          <span className="comment-time">{timeAgo(comment.createdAt)}</span>
        </div>
        <p className="comment-body" style={{ color: "var(--muted)" }}>
          This comment was removed. The thread remains for context.
        </p>
      </article>
    );
  }

  return (
    <article
      className="comment"
      data-depth={comment.depth}
      data-resolved={resolved ? "true" : undefined}
      id={`comment-${comment.id}`}
    >
      <div className="comment-head">
        <Link href={`/u/${comment.author.username}`} className="comment-author">
          <Avatar
            name={comment.author.displayName}
            src={comment.author.avatarUrl}
            size="sm"
            sample={comment.author.isSample}
          />
          <span>
            <span className="comment-author-name">{comment.author.displayName}</span>
            <span className="comment-time" style={{ marginLeft: 7 }}>
              @{comment.author.username}
              {comment.author.isSample ? <SampleMark /> : null}
            </span>
          </span>
        </Link>
        <div className="comment-flags">
          {resolved ? (
            <span className="status-badge" data-status="resolved">
              <CheckCircle2 size={9} /> Resolved
            </span>
          ) : null}
          <span className="comment-time">{timeAgo(comment.createdAt)}</span>
          {comment.editedAt ? <span className="comment-time">· edited</span> : null}
        </div>
      </div>

      {editing ? (
        <form className="comment-edit-form" onSubmit={saveEdit}>
          <textarea
            value={editDraft}
            onChange={(event) => setEditDraft(event.target.value)}
            maxLength={4000}
            aria-label="Edit comment"
          />
          <div className="comment-edit-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setEditing(false);
                setEditDraft(body);
              }}
              disabled={pending}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
              {pending ? (
                <Loader2 size={11} style={{ animation: "spin 700ms linear infinite" }} />
              ) : null}
              Save
            </button>
          </div>
        </form>
      ) : (
        <div className="comment-body">{commentBody(body)}</div>
      )}

      <div className="comment-actions">
        <VoteControl
          targetType="comment"
          targetId={comment.id}
          initialScore={comment.score}
          initialVote={comment.viewerVote}
          signedIn={signedIn}
          compact
        />
        {comment.canMarkHelpful ? (
          <button
            type="button"
            className="comment-action"
            data-active={foundHelpful ? "true" : undefined}
            onClick={toggleHelpful}
            disabled={pending}
            aria-pressed={foundHelpful}
          >
            <Check size={10} />
            Helpful {helpfulCount > 0 ? `(${formatCount(helpfulCount)})` : ""}
          </button>
        ) : helpfulCount > 0 ? (
          <span className="comment-action" title="Marked helpful by the builder">
            <Check size={10} /> {formatCount(helpfulCount)} helpful
          </span>
        ) : null}
        {comment.canResolve ? (
          <button
            type="button"
            className="comment-action"
            data-active={resolved ? "true" : undefined}
            onClick={toggleResolved}
            disabled={pending}
            aria-pressed={resolved}
          >
            <CheckCircle2 size={10} />
            {resolved ? "Resolved" : "Mark resolved"}
          </button>
        ) : null}
        {comment.depth === 0 ? (
          <button
            type="button"
            className="comment-action"
            onClick={() => {
              if (!signedIn) {
                window.location.href = `/login?next=${encodeURIComponent(
                  window.location.pathname + window.location.search,
                )}`;
                return;
              }
              setReplying((value) => !value);
            }}
          >
            <CornerDownRight size={10} /> Reply
          </button>
        ) : null}
        {comment.canEdit ? (
          <button
            type="button"
            className="comment-action"
            onClick={() => setEditing(true)}
            disabled={pending}
          >
            <Pencil size={10} /> Edit
          </button>
        ) : null}
        {comment.canDelete ? (
          <button
            type="button"
            className="comment-action"
            onClick={remove}
            disabled={pending}
          >
            <Trash2 size={10} /> Delete
          </button>
        ) : null}
      </div>

      {replying ? (
        <form className="comment-reply-form" onSubmit={submitReply}>
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={`Reply to ${comment.author.displayName}…`}
            maxLength={4000}
            autoFocus
            aria-label={`Reply to ${comment.author.displayName}`}
          />
          <div className="comment-reply-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setReplying(false)}
              disabled={pending}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={pending || !draft.trim()}>
              {pending ? (
                <Loader2 size={11} style={{ animation: "spin 700ms linear infinite" }} />
              ) : (
                <Send size={11} />
              )}
              Reply
            </button>
          </div>
        </form>
      ) : null}

      {comment.replies?.length ? (
        <div className="comment-replies">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              signedIn={signedIn}
              onReply={onReply}
              onReload={onReload}
            />
          ))}
        </div>
      ) : null}
    </article>
  );
}

export function Comments({
  projectId,
  initial,
  signedIn,
  currentPath,
}: {
  projectId: string;
  initial: CommentPage;
  signedIn: boolean;
  currentPath: string;
}) {
  const { toast } = useToast();
  const [comments, setComments] = useState<CommentView[]>(initial.comments);
  const [sort, setSort] = useState<Sort>("best");
  const [page, setPage] = useState(initial.page);
  const [total, setTotal] = useState(initial.total);
  const [totalTopLevel, setTotalTopLevel] = useState(initial.totalTopLevel);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState("");
  const [posting, setPosting] = useState(false);

  async function load(nextSort: Sort, nextPage: number, append: boolean) {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        targetType: "project",
        targetId: projectId,
        sort: nextSort,
        page: String(nextPage),
      });
      const result = await apiRequest<CommentPage>(`/api/comments?${params.toString()}`);
      setComments((current) =>
        append ? [...current, ...result.comments] : result.comments,
      );
      setPage(result.page);
      setTotal(result.total);
      setTotalTopLevel(result.totalTopLevel);
      setHasMore(result.hasMore);
    } catch (error) {
      toast({ title: "Could not load comments", message: errorMessage(error), tone: "error" });
    } finally {
      setLoading(false);
    }
  }

  function changeSort(next: Sort) {
    if (next === sort) return;
    setSort(next);
    void load(next, 1, false);
  }

  async function reload() {
    await load(sort, 1, false);
  }

  async function postComment(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.trim() || posting) return;
    setPosting(true);
    try {
      await apiRequest<{ comment: CommentView }>("/api/comments", {
        method: "POST",
        body: { targetType: "project", targetId: projectId, body: draft.trim() },
      });
      setDraft("");
      toast({ title: "Comment posted", tone: "success" });
      await load(sort, 1, false);
    } catch (error) {
      toast({ title: "Comment not posted", message: errorMessage(error), tone: "error" });
    } finally {
      setPosting(false);
    }
  }

  async function reply(parent: CommentView, body: string): Promise<boolean> {
    try {
      const result = await apiRequest<{ comment: CommentView }>("/api/comments", {
        method: "POST",
        body: {
          targetType: "project",
          targetId: projectId,
          parentId: parent.parentId ?? parent.id,
          body,
        },
      });
      setComments((current) =>
        current.map((comment) => {
          if (comment.id !== parent.id) return comment;
          return {
            ...comment,
            replies: [...(comment.replies ?? []), result.comment],
          };
        }),
      );
      setTotal((value) => value + 1);
      toast({ title: "Reply posted", tone: "success" });
      return true;
    } catch (error) {
      toast({ title: "Reply not posted", message: errorMessage(error), tone: "error" });
      return false;
    }
  }

  return (
    <section className="comments-section" id="discussion" aria-labelledby="comments-title">
      <div className="comments-head">
        <div>
          <span className="eyebrow">Discussion</span>
          <h2 className="comments-title" id="comments-title">
            {total ? `${formatCount(total)} ${total === 1 ? "note" : "notes"}` : "Start the conversation"}
          </h2>
        </div>
        <div className="comment-sort" role="group" aria-label="Sort comments">
          <span>Sort</span>
          {SORTS.map((option) => (
            <button
              key={option.value}
              type="button"
              data-active={sort === option.value ? "true" : undefined}
              onClick={() => changeSort(option.value)}
              disabled={loading}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {signedIn ? (
        <form className="comment-composer" onSubmit={postComment}>
          <label className="sr-only" htmlFor="comment-body">
            Add a comment
          </label>
          <textarea
            id="comment-body"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={4000}
            placeholder="Ask a question, point at something specific, or describe what you noticed. Considered feedback beats applause."
          />
          <div className="comment-composer-foot">
            <span className="composer-hint">
              Markdown is not rendered in comments. {draft.length}/4000
            </span>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={posting || !draft.trim()}
            >
              {posting ? (
                <Loader2 size={11} style={{ animation: "spin 700ms linear infinite" }} />
              ) : (
                <Send size={11} />
              )}
              {posting ? "Posting…" : "Post comment"}
            </button>
          </div>
        </form>
      ) : (
        <div className="comment-login">
          <Link href={`/login?next=${encodeURIComponent(currentPath)}`}>Sign in</Link> to
          join the discussion. Thoughtful critique is the point.
        </div>
      )}

      <div className="comment-list">
        {comments.length ? (
          comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              signedIn={signedIn}
              onReply={reply}
              onReload={reload}
            />
          ))
        ) : (
          <div className="comment-empty">
            <MessageSquare size={15} style={{ marginBottom: 6 }} />
            <div>
              No notes yet. {signedIn ? "Be the first to look closely." : "Sign in to add the first note."}
            </div>
          </div>
        )}
      </div>

      {hasMore ? (
        <div className="comments-more">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => void load(sort, page + 1, true)}
            disabled={loading}
          >
            {loading ? (
              <Loader2 size={11} style={{ animation: "spin 700ms linear infinite" }} />
            ) : null}
            Load more comments
          </button>
        </div>
      ) : totalTopLevel > comments.length && !loading ? (
        <p className="composer-hint" style={{ marginTop: 12, textAlign: "center" }}>
          Showing {comments.length} of {totalTopLevel} threads.
        </p>
      ) : null}
    </section>
  );
}
