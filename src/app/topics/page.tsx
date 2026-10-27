import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatCount } from "@/lib/format";
import { getTopicsWithCounts } from "@/server/projects";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Topics",
  description:
    "Browse HATCH by thread of work: interfaces, infrastructure, AI, developer tools, creative coding, and more.",
};

export default async function TopicsPage() {
  const topics = await getTopicsWithCounts();

  return (
    <div className="page">
      <div className="shell">
        <header className="topics-head">
          <div>
            <span className="eyebrow">Rooms, not algorithms</span>
            <h1 className="topics-title">
              Find your <em>thread.</em>
            </h1>
          </div>
          <p className="topics-copy">
            Topics gather work by discipline and technology, not by engagement.
            Pick a room and read what people are actually making in it.
          </p>
        </header>

        {topics.length ? (
          <div className="topics-list">
            {topics.map((topic, index) => (
              <Link
                key={topic.slug}
                href={`/topics/${topic.slug}`}
                className="topic-index-card"
              >
                <span className="topic-index-card-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="topic-index-card-count">
                  {formatCount(topic.projectCount)}{" "}
                  {topic.projectCount === 1 ? "project" : "projects"}
                </span>
                <span className="topic-index-card-name">{topic.name}</span>
                <span className="topic-index-card-desc">{topic.description}</span>
                {topic.technologies.length ? (
                  <span className="topic-index-card-tech">
                    {topic.technologies.slice(0, 4).map((technology) => (
                      <span className="tag" key={technology}>
                        {technology}
                      </span>
                    ))}
                  </span>
                ) : null}
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state" style={{ marginTop: 30 }}>
            <h3 className="empty-title">No topics have been planted yet</h3>
            <p className="empty-desc">
              Topics are curated by the community. Until then, the full feed is the
              best place to wander.
            </p>
            <div className="empty-actions">
              <Link href="/explore" className="btn btn-secondary">
                Explore all work
              </Link>
            </div>
          </div>
        )}

        <div className="home-cta">
          <div>
            <span className="eyebrow">Your work belongs somewhere</span>
            <h2 className="home-cta-title">
              Add a room to the <em>house.</em>
            </h2>
          </div>
          <div className="action-cluster">
            <Link href="/submit" className="btn btn-primary btn-lg">
              Share a project <ArrowRight size={13} />
            </Link>
            <Link href="/about" className="btn btn-secondary btn-lg">
              How topics work
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
