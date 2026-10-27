"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CornerDownLeft,
  Hash,
  Search,
  User,
  X,
} from "lucide-react";
import type { AuthorView, ProjectCardView } from "@/lib/types";

type TopicResult = {
  slug: string;
  name: string;
  description: string;
  technologies: string[];
};

type SearchResults = {
  projects: ProjectCardView[];
  users: (AuthorView & { bio?: string })[];
  topics: TopicResult[];
};

type ResultItem = {
  key: string;
  href: string;
  title: string;
  sub: string;
  group: string;
  icon: React.ReactNode;
  image?: string | null;
};

const EMPTY: SearchResults = { projects: [], users: [], topics: [] };

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 30);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults(EMPTY);
      setSelected(0);
    }
  }, [open]);

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      setResults(EMPTY);
      setLoading(false);
      return;
    }
    const id = ++requestId.current;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(clean)}`, {
          headers: { accept: "application/json" },
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload?.error?.message ?? "Search failed.");
        if (requestId.current === id) {
          setResults(payload.data as SearchResults);
          setSelected(0);
        }
      } catch {
        if (requestId.current === id) setResults(EMPTY);
      } finally {
        if (requestId.current === id) setLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  const quickLinks: ResultItem[] = [
    {
      key: "q-explore",
      href: "/explore",
      title: "Explore the commons",
      sub: "Search and filter every published project",
      group: "Jump to",
      icon: <Search size={14} />,
    },
    {
      key: "q-topics",
      href: "/topics",
      title: "Browse topics",
      sub: "Find work by discipline and stack",
      group: "Jump to",
      icon: <Hash size={14} />,
    },
    {
      key: "q-submit",
      href: "/submit",
      title: "Submit a project",
      sub: "Put something on the bench",
      group: "Jump to",
      icon: <ArrowRight size={14} />,
    },
  ];

  const items: ResultItem[] = query.trim().length < 2
    ? quickLinks
    : [
        ...results.projects.map((project) => ({
          key: `p-${project.id}`,
          href: `/project/${project.slug}`,
          title: project.title,
          sub: project.tagline,
          group: "Projects",
          icon: <ArrowRight size={14} />,
          image: project.cover?.url,
        })),
        ...results.users.map((user) => ({
          key: `u-${user.id}`,
          href: `/u/${user.username}`,
          title: user.displayName,
          sub: `@${user.username}${user.bio ? ` — ${user.bio}` : ""}`,
          group: "Builders",
          icon: <User size={14} />,
          image: user.avatarUrl,
        })),
        ...results.topics.map((topic) => ({
          key: `t-${topic.slug}`,
          href: `/topics/${topic.slug}`,
          title: topic.name,
          sub: topic.description,
          group: "Topics",
          icon: <Hash size={14} />,
        })),
      ];

  function go(href: string) {
    onClose();
    router.push(href);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelected((current) => Math.min(items.length - 1, current + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelected((current) => Math.max(0, current - 1));
    } else if (event.key === "Enter" && items[selected]) {
      event.preventDefault();
      go(items[selected].href);
    }
  }

  if (!open) return null;

  let lastGroup = "";
  return (
    <div
      className="command-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Search HATCH"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="command">
        <div className="command-head">
          <Search size={16} className="muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search projects, builders, topics…"
            aria-label="Search"
            autoComplete="off"
          />
          <button type="button" className="command-close" onClick={onClose} aria-label="Close search">
            <X size={16} />
          </button>
        </div>
        <div className="command-body">
          {query.trim().length >= 2 && loading ? (
            <div className="command-empty">
              <span className="spinner" style={{ margin: "0 auto 8px" }} />
              Searching…
            </div>
          ) : items.length === 0 ? (
            <div className="command-empty">
              No results for “{query.trim()}”. Try a project title, stack, or builder.
            </div>
          ) : (
            items.map((item, index) => {
              const showGroup = item.group !== lastGroup;
              lastGroup = item.group;
              return (
                <div key={item.key}>
                  {showGroup ? <div className="command-section">{item.group}</div> : null}
                  <button
                    type="button"
                    className="command-item"
                    data-selected={index === selected}
                    onMouseEnter={() => setSelected(index)}
                    onClick={() => go(item.href)}
                  >
                    <span className="command-item-icon">
                      {item.image ? (
                        <img src={item.image} alt="" />
                      ) : (
                        item.icon
                      )}
                    </span>
                    <span className="command-item-text">
                      <span className="command-item-title">{item.title}</span>
                      <span className="command-item-sub">{item.sub}</span>
                    </span>
                    <CornerDownLeft size={11} className="muted" />
                  </button>
                </div>
              );
            })
          )}
        </div>
        <div className="command-foot">
          <span>↑↓ to navigate · ↵ to open · esc to close</span>
          <span>HATCH SEARCH</span>
        </div>
      </div>
    </div>
  );
}
