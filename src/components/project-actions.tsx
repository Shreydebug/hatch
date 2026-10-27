"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bookmark, Check, Link2, Share2 } from "lucide-react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { useToast } from "@/components/providers";
import { ReportButton } from "@/components/report-button";

export function ProjectActions({
  projectId,
  slug,
  title,
  initialBookmarked,
  initialBookmarkCount,
  signedIn,
  canReport,
  layout = "masthead",
}: {
  projectId: string;
  slug: string;
  title: string;
  initialBookmarked: boolean;
  initialBookmarkCount: number;
  signedIn: boolean;
  canReport: boolean;
  layout?: "masthead" | "side";
}) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [bookmarkCount, setBookmarkCount] = useState(initialBookmarkCount);
  const [pending, setPending] = useState(false);
  const [shared, setShared] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();

  async function toggleBookmark() {
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (pending) return;
    setPending(true);
    const next = !bookmarked;
    setBookmarked(next);
    setBookmarkCount((count) => Math.max(0, count + (next ? 1 : -1)));
    try {
      const result = next
        ? await apiRequest<{ bookmarked: boolean; bookmarkCount: number }>("/api/bookmarks", {
            method: "PUT",
            body: { targetType: "project", targetId: projectId },
          })
        : await apiRequest<{ bookmarked: boolean; bookmarkCount: number }>("/api/bookmarks", {
            method: "DELETE",
            body: { targetType: "project", targetId: projectId },
          });
      setBookmarked(result.bookmarked);
      setBookmarkCount(result.bookmarkCount);
      toast({
        title: result.bookmarked ? "Saved to your collection" : "Removed from saved",
        tone: "success",
      });
      router.refresh();
    } catch (error) {
      setBookmarked(!next);
      setBookmarkCount((count) => Math.max(0, count + (next ? -1 : 1)));
      toast({ title: "Bookmark not saved", message: errorMessage(error), tone: "error" });
    } finally {
      setPending(false);
    }
  }

  async function share() {
    const url = `${window.location.origin}/project/${slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: `Take a look at ${title} on HATCH.`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShared(true);
      window.setTimeout(() => setShared(false), 2200);
      toast({ title: "Link copied", message: url, tone: "success" });
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      toast({
        title: "Could not share",
        message: "Copy the address from your browser instead.",
        tone: "error",
      });
    }
  }

  if (layout === "side") {
    return (
      <div className="project-side-actions">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={toggleBookmark}
          disabled={pending}
          data-active={bookmarked ? "true" : undefined}
          aria-pressed={bookmarked}
        >
          <Bookmark size={12} fill={bookmarked ? "currentColor" : "none"} />
          {bookmarked ? "Saved" : "Save"}
          <span className="mono" style={{ opacity: 0.65 }}>
            {bookmarkCount}
          </span>
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={share}>
          {shared ? <Check size={12} /> : <Share2 size={12} />}
          {shared ? "Copied" : "Share"}
        </button>
        {canReport ? (
          <ReportButton
            targetType="project"
            targetId={projectId}
            targetLabel={title}
            signedIn={signedIn}
            variant="text"
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="masthead-secondary-actions">
      <button
        type="button"
        className="btn btn-secondary"
        onClick={toggleBookmark}
        disabled={pending}
        data-active={bookmarked ? "true" : undefined}
        aria-pressed={bookmarked}
        aria-label={bookmarked ? "Remove bookmark" : "Bookmark project"}
        title={bookmarked ? `Saved · ${bookmarkCount}` : `Save · ${bookmarkCount}`}
      >
        <Bookmark size={14} fill={bookmarked ? "currentColor" : "none"} />
      </button>
      <button
        type="button"
        className="btn btn-secondary"
        onClick={share}
        aria-label="Share project"
        title="Share project"
      >
        {shared ? <Check size={14} /> : <Link2 size={14} />}
      </button>
      {canReport ? (
        <ReportButton
          targetType="project"
          targetId={projectId}
          targetLabel={title}
          signedIn={signedIn}
        />
      ) : null}
    </div>
  );
}
