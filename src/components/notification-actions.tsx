"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { useToast } from "@/components/providers";

export function MarkAllReadButton({ unread }: { unread: number }) {
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  async function markAll() {
    setPending(true);
    try {
      const result = await apiRequest<{ marked: number }>("/api/notifications", {
        method: "PATCH",
      });
      toast({
        title: result.marked ? "Inbox cleared" : "Nothing unread",
        message: result.marked
          ? `${result.marked} notification${result.marked === 1 ? "" : "s"} marked as read.`
          : undefined,
        tone: "success",
      });
      router.refresh();
    } catch (error) {
      toast({ title: "Could not mark notifications", message: errorMessage(error), tone: "error" });
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      className="btn btn-secondary btn-sm"
      onClick={markAll}
      disabled={pending || unread === 0}
    >
      {pending ? (
        <Loader2 size={11} style={{ animation: "spin 700ms linear infinite" }} />
      ) : (
        <Check size={11} />
      )}
      {unread ? `Mark ${unread} read` : "All read"}
    </button>
  );
}

export function NotificationLink({
  id,
  href,
  unread,
  children,
}: {
  id: string;
  href: string;
  unread: boolean;
  children: React.ReactNode;
}) {
  function markRead() {
    if (!unread) return;
    void fetch(`/api/notifications/${id}`, {
      method: "PATCH",
      credentials: "same-origin",
      headers: { accept: "application/json" },
    }).catch(() => undefined);
  }

  return (
    <a href={href} className="notification-link" onClick={markRead}>
      {children}
    </a>
  );
}
