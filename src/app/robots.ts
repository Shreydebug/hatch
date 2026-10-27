import type { MetadataRoute } from "next";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/explore", "/topics", "/about", "/project/", "/u/"],
        disallow: [
          "/api/",
          "/admin",
          "/admin/",
          "/studio",
          "/studio/",
          "/settings",
          "/notifications",
          "/saved",
          "/submit",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
