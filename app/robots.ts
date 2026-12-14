import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: "https://obrye.global/sitemap.xml",
    host: "https://obrye.global",
  };
}
