/** @jest-environment node */

import { readdirSync, statSync } from "node:fs"
import path from "node:path"
import { isKnownPage, publicPaths } from "@/app/site-routes"
import sitemap from "@/app/sitemap"

const appDir = path.join(process.cwd(), "app")

/** Every `page.tsx` under `app/`, as the URL path Next serves it at (route groups dropped). */
function pageRoutes(dir = appDir, segments: string[] = []): string[] {
  const routes: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    if (statSync(full).isDirectory()) {
      const isGroup = /^\(.+\)$/.test(entry)
      routes.push(...pageRoutes(full, isGroup ? segments : [...segments, entry]))
    } else if (entry === "page.tsx") {
      routes.push(`/${segments.join("/")}`)
    }
  }
  return routes
}

describe("site routes", () => {
  const routes = pageRoutes()
  const staticRoutes = routes.filter((route) => !route.includes("["))
  const dynamicRoutes = routes.filter((route) => route.includes("["))

  it("registers every static page in publicPaths, which the sitemap and the 404 logic share", () => {
    const unregistered = staticRoutes.filter((route) => !(publicPaths as readonly string[]).includes(route))
    // Add a page's path to publicPaths in app/site-routes.ts. Otherwise a Markdown client gets a
    // Markdown 404 for a page that exists and the sitemap omits it.
    expect(unregistered).toEqual([])
  })

  it("has a page for every path in publicPaths", () => {
    expect([...publicPaths].filter((route) => !staticRoutes.includes(route))).toEqual([])
  })

  it("treats every dynamic page as known for any id", () => {
    const unknown = dynamicRoutes.filter((route) => !isKnownPage(route.replace(/\[[^\]]+\]/g, "sample")))
    // Add a pattern for the route to previewPatterns in app/site-routes.ts.
    expect(unknown).toEqual([])
  })

  it("does not treat a missing path as a page", () => {
    expect(isKnownPage("/missing-page")).toBe(false)
    expect(isKnownPage("/preview")).toBe(false)
    expect(isKnownPage("/try/extra")).toBe(false)
  })

  it("lists every public path in the sitemap", () => {
    const urls = sitemap().map((entry) => new URL(entry.url).pathname)
    expect(urls).toEqual([...publicPaths])
  })
})
