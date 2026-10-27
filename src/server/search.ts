import { collections } from "@/lib/db";
import type { SessionUser } from "@/lib/types";
import { listFeed } from "./projects";
import { searchUsers } from "./users";

export async function globalSearch(q: string, viewer?: SessionUser | null) {
  const clean = q.trim().slice(0, 100);
  if (!clean) return { projects: [], users: [], topics: [] };
  const { topics } = await collections();
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escaped, "i");
  const [feed, userResults, topicDocs] = await Promise.all([
    listFeed(
      {
        mode: "fresh",
        page: 1,
        q: clean,
        sort: "relevance",
      },
      viewer,
    ),
    searchUsers(clean, 5),
    topics
      .find(
        { $or: [{ name: regex }, { description: regex }, { technologies: regex }] },
        { projection: { slug: 1, name: 1, description: 1, technologies: 1 } },
      )
      .sort({ order: 1 })
      .limit(4)
      .toArray(),
  ]);
  return {
    projects: feed.projects.slice(0, 5),
    users: userResults,
    topics: topicDocs.map((topic) => ({
      slug: topic.slug,
      name: topic.name,
      description: topic.description,
      technologies: topic.technologies,
    })),
  };
}
