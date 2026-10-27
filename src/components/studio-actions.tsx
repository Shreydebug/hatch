"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  Eye,
  GitCommit,
  Loader2,
  MoreHorizontal,
  Pencil,
  Send,
  Trash2,
} from "lucide-react";
import { useToast } from "@/components/providers";
import { apiRequest, errorMessage } from "@/lib/client-api";

export function StudioActions({
  projectId,
  slug,
  title,
  status,
}: {
  projectId: string;
  slug: string;
  title: string;
  status: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function publish() {
    if (pending) return;
    setPending("publish");
    try {
      await apiRequest(`/api/projects/${projectId}`, {
        method: "PATCH",
        body: { status: "published" },
      });
      toast({
        title: "Project published",
        message: "The first immutable version snapshot has been created.",
        tone: "success",
      });
      router.refresh();
    } catch (error) {
      toast({ title: "Could not publish", message: errorMessage(error), tone: "error" });
    } finally {
      setPending(null);
    }
  }

  async function archive() {
    if (pending) return;
    if (!window.confirm(`Archive “${title}”? It will leave public feeds but stay in your studio.`)) {
      return;
    }
    setPending("archive");
    try {
      await apiRequest(`/api/projects/${projectId}`, {
        method: "PATCH",
        body: { status: "archived" },
      });
      toast({
        title: "Project archived",
        message: "The history remains intact. This action cannot be undone from the studio.",
        tone: "success",
      });
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast({ title: "Could not archive", message: errorMessage(error), tone: "error" });
    } finally {
      setPending(null);
    }
  }

  async function remove() {
    if (pending) return;
    if (
      !window.confirm(
        `Delete “${title}”? It will disappear from your studio and public pages. The record is soft-deleted.`,
      )
    ) {
      return;
    }
    setPending("delete");
    try {
      await apiRequest(`/api/projects/${projectId}`, { method: "DELETE" });
      toast({ title: "Project deleted", tone: "success" });
      setOpen(false);
      router.push("/studio");
      router.refresh();
    } catch (error) {
      toast({ title: "Could not delete", message: errorMessage(error), tone: "error" });
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="studio-row-actions">
      <Link href={`/project/${slug}`} className="btn btn-secondary">
        <Eye size={11} /> View
      </Link>
      <Link href={`/studio/${projectId}/edit`} className="btn btn-secondary">
        <Pencil size={11} /> Edit
      </Link>
      {status === "published" ? (
        <Link href={`/studio/${projectId}/iterate`} className="btn btn-primary">
          <GitCommit size={11} /> Iterate
        </Link>
      ) : status === "draft" ? (
        <button
          type="button"
          className="btn btn-primary"
          onClick={publish}
          disabled={pending !== null}
        >
          {pending === "publish" ? (
            <Loader2 size={11} style={{ animation: "spin 700ms linear infinite" }} />
          ) : (
            <Send size={11} />
          )}
          Publish
        </button>
      ) : null}
      <div className="studio-menu" ref={menuRef}>
        <button
          type="button"
          className="btn btn-secondary btn-icon"
          onClick={() => setOpen((value) => !value)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="More project actions"
        >
          <MoreHorizontal size={14} />
        </button>
        {open ? (
          <div className="studio-menu-pop" role="menu">
            {status !== "archived" ? (
              <button
                type="button"
                className="menu-button"
                onClick={archive}
                disabled={pending !== null}
                role="menuitem"
              >
                {pending === "archive" ? (
                  <Loader2 size={12} style={{ animation: "spin 700ms linear infinite" }} />
                ) : (
                  <Archive size={12} />
                )}
                Archive project
              </button>
            ) : null}
            <button
              type="button"
              className="menu-button"
              onClick={remove}
              disabled={pending !== null}
              role="menuitem"
              style={{ color: "var(--danger)" }}
            >
              {pending === "delete" ? (
                <Loader2 size={12} style={{ animation: "spin 700ms linear infinite" }} />
              ) : (
                <Trash2 size={12} />
              )}
              Delete project
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
