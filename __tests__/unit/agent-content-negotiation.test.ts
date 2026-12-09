/** @jest-environment node */

import { NextRequest } from "next/server"
import { middleware } from "@/middleware"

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
})
