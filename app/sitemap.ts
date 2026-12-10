import type { MetadataRoute } from "next"
import { siteUrl } from "@/app/site-config"

const publicPaths = ["/", "/try", "/about", "/contact", "/privacy"]

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date()

  return publicPaths.map((path) => ({
    url: new URL(path, siteUrl).toString(),
    lastModified,
  }))
}
