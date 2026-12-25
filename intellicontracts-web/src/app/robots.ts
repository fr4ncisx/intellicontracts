import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/how-it-works", "/verify", "/login", "/register"],
        disallow: [
          "/contracts/",
          "/sign/",
          "/settings/",
          "/forbidden",
          "/unauthorized",
          "/rate-limited",
          "/api/",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
