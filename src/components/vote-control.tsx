"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowDown, ArrowUp } from "lucide-react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { useToast } from "@/components/providers";

type VoteValue = 1 | -1 | 0;

export function VoteControl({
  targetType,
  targetId,
  initialScore,
  initialVote,
  signedIn,
  disabled = false,
  disabledReason,
  compact = false,
}: {
  targetType: "project" | "comment";
  targetId: string;
  initialScore: number;
  initialVote: VoteValue;
  signedIn: boolean;
  disabled?: boolean;
  disabledReason?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const [score, setScore] = useState(initialScore);
  const [vote, setVote] = useState<VoteValue>(initialVote);
  const [pending, setPending] = useState(false);

  async function apply(next: 1 | -1) {
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (pending || disabled) return;
    setPending(true);
    const previous = { score, vote };
    const removing = vote === next;
    setVote(removing ? 0 : next);
    setScore(score + (removing ? -next : next - vote));
    try {
      const result = removing
        ? await apiRequest<{ score: number; viewerVote: VoteValue }>("/api/votes", {
            method: "DELETE",
            body: { targetType, targetId },
          })
        : await apiRequest<{ score: number; viewerVote: VoteValue }>("/api/votes", {
            method: "PUT",
            body: { targetType, targetId, value: next },
          });
      setScore(result.score);
      setVote(result.viewerVote);
    } catch (error) {
      setScore(previous.score);
      setVote(previous.vote);
      toast({ title: "Vote not saved", message: errorMessage(error), tone: "error" });
    } finally {
      setPending(false);
    }
  }

  if (compact) {
    return (
      <span className="comment-vote" aria-label="Vote on this comment">
        <button
          type="button"
          className="comment-action"
          data-active={vote === 1 ? "true" : undefined}
          onClick={() => apply(1)}
          disabled={pending || disabled}
          aria-label={vote === 1 ? "Remove upvote" : "Upvote"}
          title={disabled ? disabledReason : "Upvote"}
        >
          <ArrowUp size={11} />
        </button>
        <span className="comment-vote-score">{score}</span>
        <button
          type="button"
          className="comment-action"
          data-active={vote === -1 ? "down" : undefined}
          onClick={() => apply(-1)}
          disabled={pending || disabled}
          aria-label={vote === -1 ? "Remove downvote" : "Downvote"}
          title={disabled ? disabledReason : "Downvote"}
        >
          <ArrowDown size={11} />
        </button>
      </span>
    );
  }

  return (
    <div className="vote-stack" aria-label="Vote on this project">
      <button
        type="button"
        data-active={vote === 1 ? "up" : undefined}
        onClick={() => apply(1)}
        disabled={pending || disabled}
        aria-label={vote === 1 ? "Remove upvote" : "Upvote"}
        title={disabled ? disabledReason : vote === 1 ? "Remove upvote" : "Upvote"}
      >
        <ArrowUp size={15} />
      </button>
      <span className="vote-score" aria-live="polite">
        {score}
      </span>
      <button
        type="button"
        data-active={vote === -1 ? "down" : undefined}
        onClick={() => apply(-1)}
        disabled={pending || disabled}
        aria-label={vote === -1 ? "Remove downvote" : "Downvote"}
        title={disabled ? disabledReason : vote === -1 ? "Remove downvote" : "Downvote"}
      >
        <ArrowDown size={15} />
      </button>
    </div>
  );
}
