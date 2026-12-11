/** @jest-environment node */

import { readdirSync, statSync } from "node:fs"
import path from "node:path"
import { NextRequest } from "next/server"
import { middleware } from "@/middleware"
import { siteDescription, siteTitle } from "@/app/site-config"

describe("agent content negotiation", () => {
  it("serves the homepage as Markdown when requested", async () => {
    const response = middleware(
      new NextRequest("https://livepage.example/", {
        headers: { accept: "text/markdown" },
      }),
    )

    expect(response.status).toBe(200)
    expect(response.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8")
    expect(response.headers.get("Vary")).toBe("Accept")
    await expect(response.text()).resolves.toContain("# LivePage")
  })

  it("keeps HTML requests on the HTML route and varies on Accept", () => {
    const response = middleware(
      new NextRequest("https://livepage.example/", {
        headers: { accept: "text/html" },
      }),
    )

    expect(response.headers.get("Vary")).toContain("Accept")
    expect(response.headers.get("x-middleware-next")).toBe("1")
  })

  it("returns a linked Markdown 404 for unknown paths that request Markdown", async () => {
    const response = middleware(
      new NextRequest("https://livepage.example/missing-page", {
        headers: { accept: "text/markdown" },
      }),
    )

    expect(response.status).toBe(404)
    expect(response.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8")
    await expect(response.text()).resolves.toContain("[Sitemap](https://livepage.example/sitemap.xml)")
  })

  it("does not treat a zero-quality Markdown type as a Markdown request", () => {
    const response = middleware(
      new NextRequest("https://livepage.example/", {
        headers: { accept: "text/markdown;q=0, text/html" },
      }),
    )

    expect(response.headers.get("x-middleware-next")).toBe("1")
  })

  it("keeps dynamic preview routes on their HTML route", () => {
    const response = middleware(
      new NextRequest("https://livepage.example/preview/page-templates/landing", {
        headers: { accept: "text/markdown" },
      }),
    )

    expect(response.headers.get("x-middleware-next")).toBe("1")
  })

  describe("quality values", () => {
    const negotiate = (accept: string) =>
      middleware(new NextRequest("https://livepage.example/", { headers: { accept } }))
        .headers.get("Content-Type")

    it("prefers HTML when it has the higher quality value", () => {
      expect(negotiate("text/markdown;q=0.5, text/html;q=1.0")).toBeNull()
    })

    it("prefers Markdown when it has the higher quality value", () => {
      expect(negotiate("text/html;q=0.5, text/markdown;q=1.0")).toBe("text/markdown; charset=utf-8")
    })

    it("breaks a tie by listing order when both types are named", () => {
      expect(negotiate("text/markdown, text/html")).toBe("text/markdown; charset=utf-8")
      expect(negotiate("text/html, text/markdown")).toBeNull()
    })

    it("serves Markdown when HTML is only matched by a wildcard of equal quality", () => {
      expect(negotiate("text/markdown, */*")).toBe("text/markdown; charset=utf-8")
      expect(negotiate("text/markdown;q=0.4, */*")).toBeNull()
    })

    it("serves HTML to browsers and to curl's default Accept", () => {
      expect(negotiate("*/*")).toBeNull()
      expect(negotiate("text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")).toBeNull()
    })

    it("ignores a Markdown range with an invalid quality value", () => {
      expect(negotiate("text/markdown;q=abc, text/html")).toBeNull()
    })
  })

  it("does not return a Markdown 404 for any static page route in app/", () => {
    const appDir = path.join(process.cwd(), "app")
    const routes: string[] = []
    const walk = (dir: string, segments: string[]) => {
      for (const name of readdirSync(dir)) {
        const full = path.join(dir, name)
        if (statSync(full).isDirectory()) {
          if (!name.startsWith("[") && !name.startsWith("(")) walk(full, [...segments, name])
        } else if (name === "page.tsx") {
          routes.push("/" + segments.join("/"))
        }
      }
    }
    walk(appDir, [])

    expect(routes).toEqual(expect.arrayContaining(["/", "/try"]))
    for (const route of routes) {
      const response = middleware(
        new NextRequest(`https://livepage.example${route}`, { headers: { accept: "text/markdown" } }),
      )
      // A known page is never answered with the Markdown 404; add new routes to isKnownPage.
      expect([route, response.status]).not.toEqual([route, 404])
    }
  })

  it("builds the Markdown homepage from the same title and description as the HTML metadata", async () => {
    const response = middleware(
      new NextRequest("https://livepage.example/", { headers: { accept: "text/markdown" } }),
    )
    const body = await response.text()

    expect(body.startsWith(`# ${siteTitle}\n`)).toBe(true)
    expect(body).toContain(siteDescription)
    expect(body).toContain("[Contact](/contact)")
    expect(body).not.toMatch(/mailto:|[\w.+-]+@[\w-]+\.[\w.-]+/)
  })
})
