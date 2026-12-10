import type { MetadataRoute } from "next"
import { siteUrl } from "@/app/site-config"
import { publicPaths } from "@/app/site-routes"

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date()

  return publicPaths.map((path) => ({
    url: new URL(path, siteUrl).toString(),
    lastModified,
  }))
}
