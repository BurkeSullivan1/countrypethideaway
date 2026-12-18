import type { MetadataRoute } from "next";
import { services, siteUrl } from "@/lib/content";

export const sitePaths = [
  "/",
  ...services.map((s) => `/${s.slug}`),
  "/rates",
  "/about",
  "/gallery",
  "/policies",
  "/contact",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return sitePaths.map((path) => ({
    url: path === "/" ? `${siteUrl}/` : `${siteUrl}${path}`,
    changeFrequency: "monthly",
    priority: path === "/" ? 1 : path === "/contact" ? 0.9 : 0.7,
  }));
}
