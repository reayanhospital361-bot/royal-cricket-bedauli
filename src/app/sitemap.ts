import type { MetadataRoute } from "next";

const BASE_URL =
  "https://royal-cricket-bedauli.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/live-score",
    "/matches",
    "/news",
    "/player-hub",
    "/players",
    "/points-table",
    "/rankings",
    "/records",
    "/scorecards",
    "/services",
    "/support",
    "/teams",
    "/tournament-center",
    "/tournaments",
    "/videos",
  ];

  return routes.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1 : 0.8,
  }));
}
