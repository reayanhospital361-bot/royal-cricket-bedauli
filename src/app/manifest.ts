import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Royal Cricket Bedauli",
    short_name: "Royal Cricket",
    description: "Official cricket website of Royal Cricket Bedauli, Kapilvastu, Nepal.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#009270",
    categories: ["sports", "entertainment"],
    icons: [
      {
        src: "/royal-cricket-logo.webp",
        sizes: "any",
        type: "image/webp"
      },
      {
        src: "/royal-cricket-logo.png",
        sizes: "any",
        type: "image/png"
      }
    ]
  };
}
