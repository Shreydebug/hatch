import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bookmark } from "lucide-react";
import { EmptyState, Pagination, ProjectGrid } from "@/components/ui";
import { formatCount } from "@/lib/format";
import { requirePageUser } from "@/lib/page-auth";
import { firstParam, type SearchParams } from "@/lib/query";
import { ObjectId } from "mongodb";
import { getSavedProjects } from "@/server/bookmarks";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Saved work",
  description: "Projects you bookmarked for a closer look or a later iteration.",
};

export default async function SavedPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requirePageUser("/saved");
  const params = await searchParams;
  const page = Math.max(1, Math.min(100, Number(firstParam(params.page) ?? 1) || 1));
  const saved = await getSavedProjects(new ObjectId(user.id), page);

  return (
    <div className="page">
      <div className="shell">
        <header className="saved-head">
          <div>
            <span className="eyebrow">The reading shelf</span>
            <h1 className="saved-title">
              Work worth <em>returning to.</em>
            </h1>
          </div>
          <div className="meta-row">
            <Bookmark size={12} />
            <span>
              {formatCount(saved.total)} {saved.total === 1 ? "project" : "projects"}
            </span>
          </div>
        </header>

        {saved.projects.length ? (
          <>
            <div style={{ marginTop: 22 }}>
              <ProjectGrid projects={saved.projects} />
            </div>
            <Pagination
              page={page}
              total={saved.total}
              pageSize={12}
              basePath="/saved"
              current={{ page: String(page) }}
              label="saved projects"
            />
          </>
        ) : (
          <div style={{ marginTop: 24 }}>
            <EmptyState
              title="Nothing on the shelf yet"
              description="Bookmark a project when you want to come back to it: to test it properly, borrow an idea, or follow its next iteration."
              actions={
                <>
                  <Link href="/explore" className="btn btn-primary">
                    Explore the work <ArrowRight size={12} />
                  </Link>
                  <Link href="/topics" className="btn btn-secondary">
                    Browse topics
                  </Link>
                </>
              }
            />
          </div>
        )}

        <div className="notice" style={{ marginTop: 28 }}>
          <Bookmark size={14} />
          <span>
            Bookmarks are private. They do not notify the maker and do not appear on
            your public profile.
          </span>
        </div>
      </div>
    </div>
  );
}
