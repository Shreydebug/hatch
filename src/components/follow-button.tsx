"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, Plus } from "lucide-react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { useToast } from "@/components/providers";
import { formatCount } from "@/lib/format";

export function FollowButton({
  userId,
  initialFollowing,
  initialCount,
  signedIn,
  disabled = false,
  compact = false,
}: {
  userId: string;
  initialFollowing: boolean;
  initialCount?: number;
  signedIn: boolean;
  disabled?: boolean;
  compact?: boolean;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [count, setCount] = useState(initialCount);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();

  async function toggle() {
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (pending || disabled) return;
    setPending(true);
    const next = !following;
    setFollowing(next);
    if (count !== undefined) setCount(Math.max(0, count + (next ? 1 : -1)));
    try {
      const result = next
        ? await apiRequest<{ following: boolean; followerCount: number }>("/api/follows", {
            method: "PUT",
            body: { userId },
          })
        : await apiRequest<{ following: boolean; followerCount: number }>("/api/follows", {
            method: "DELETE",
            body: { userId },
          });
      setFollowing(result.following);
      setCount(result.followerCount);
      toast({
        title: result.following ? "You are following this builder" : "Unfollowed",
        message: result.following
          ? "Their new work will appear in your Following feed."
          : undefined,
        tone: "success",
      });
      router.refresh();
    } catch (error) {
      setFollowing(!next);
      if (count !== undefined) setCount(Math.max(0, count + (next ? -1 : 1)));
      toast({ title: "Could not update follow", message: errorMessage(error), tone: "error" });
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      className={`btn ${following ? "btn-secondary" : "btn-primary"} ${compact ? "btn-sm" : ""}`}
      onClick={toggle}
      disabled={pending || disabled}
      data-active={following ? "true" : undefined}
      aria-pressed={following}
    >
      {following ? <Check size={12} /> : <Plus size={12} />}
      {following ? "Following" : "Follow"}
      {count !== undefined ? (
        <span className="mono" style={{ opacity: 0.65 }}>
          {formatCount(count)}
        </span>
      ) : null}
    </button>
  );
}
