import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: "/admin",
    },
    sitemap: "https://royal-cricket-bedauli.vercel.app/sitemap.xml",
    host: "https://royal-cricket-bedauli.vercel.app",
  };
}
