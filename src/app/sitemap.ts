import type { MetadataRoute } from "next";
import { collections, isDbConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/explore`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${baseUrl}/topics`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/login`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${baseUrl}/signup`, changeFrequency: "yearly", priority: 0.3 },
  ];

  if (!isDbConfigured()) return staticRoutes;

  try {
    const { projects, topics } = await collections();
    const [projectDocs, topicDocs] = await Promise.all([
      projects
        .find(
          {
            status: "published",
            visibility: "public",
            moderationStatus: "visible",
          },
          {
            projection: { slug: 1, updatedAt: 1 },
            sort: { updatedAt: -1 },
            limit: 5000,
          },
        )
        .toArray(),
      topics.find({}, { projection: { slug: 1 } }).toArray(),
    ]);

    return [
      ...staticRoutes,
      ...topicDocs.map((topic) => ({
        url: `${baseUrl}/topics/${topic.slug}`,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      })),
      ...projectDocs.map((project) => ({
        url: `${baseUrl}/project/${project.slug}`,
        lastModified: project.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
    ];
  } catch (error) {
    console.error("[hatch] sitemap could not query MongoDB", error);
    return staticRoutes;
  }
}
