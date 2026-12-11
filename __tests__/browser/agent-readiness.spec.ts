import { expect, test } from "@playwright/test"

test("the builder has useful no-JavaScript content without changing its interactive layout", async ({
  browser,
  request,
}) => {
  const response = await request.get("/try")
  expect(response.status()).toBe(200)
  const html = await response.text()
  const fallback = html.match(/<noscript>([\s\S]*?)<\/noscript>/i)?.[1]
  expect(fallback).toBeDefined()

  const fallbackText = fallback!
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  expect(fallbackText.length).toBeGreaterThanOrEqual(500)
  expect(fallback).toContain("<h1")
  expect(fallback).toContain("LivePageCrafter visual page builder")

  const noScriptContext = await browser.newContext({ javaScriptEnabled: false })
  try {
    const noScriptPage = await noScriptContext.newPage()
    await noScriptPage.goto("/try")
    await expect(
      noScriptPage.getByRole("heading", { name: "LivePageCrafter visual page builder" }),
    ).toBeVisible()
    await expect(noScriptPage.getByRole("link", { name: "privacy overview" })).toBeVisible()
  } finally {
    await noScriptContext.close()
  }
})

test("the homepage provides brand and product terms in HTML metadata and JSON-LD", async ({
  page,
  request,
}) => {
  const markdown = await request.get("/", { headers: { accept: "text/markdown" } })
  expect(markdown.status()).toBe(200)
  expect(markdown.headers()["content-type"]).toMatch(/^text\/markdown/)
  expect(markdown.headers().vary?.toLowerCase()).toContain("accept")
  expect(await markdown.text()).toContain("# LivePageCrafter")

  const html = await request.get("/", { headers: { accept: "text/html" } })
  expect(html.status()).toBe(200)
  expect(html.headers()["content-type"]).toMatch(/^text\/html/)
  expect(html.headers().vary?.toLowerCase()).toContain("accept")

  await page.goto("/")
  await expect(page).toHaveTitle(/LivePageCrafter.*Visual Page Builder/)
  await expect(page.getByRole("heading", { name: "LivePageCrafter visual page builder" })).toBeVisible()
  const keywords = await page.locator('meta[name="keywords"]').getAttribute("content")
  expect(keywords).toContain("LivePageCrafter page builder")
  expect(keywords).toContain("LivePageCrafter drag and drop page builder")

  const jsonLdText = await page.locator('script[type="application/ld+json"]').first().textContent()
  expect(jsonLdText).toBeTruthy()
  const jsonLd = JSON.parse(jsonLdText!)
  expect(jsonLd.name).toBe("LivePageCrafter")
  expect(jsonLd.keywords).toContain("LivePageCrafter page builder")
})

test("unknown pages return linked Markdown 404s when requested", async ({ request }) => {
  const response = await request.get("/__agent-readiness-not-found", {
    headers: { accept: "text/markdown" },
  })

  expect(response.status()).toBe(404)
  expect(response.headers()["content-type"]).toMatch(/^text\/markdown/)
  expect(response.headers().vary?.toLowerCase()).toContain("accept")
  const body = await response.text()
  expect(body.length).toBeGreaterThan(20)
  expect(body).toContain("The requested LivePageCrafter page does not exist.")
  expect(body).toContain("/sitemap.xml")
})

test("public trust pages and discovery files are available and complete", async ({ request }) => {
  for (const route of ["/about", "/contact", "/privacy"]) {
    const response = await request.get(route)
    expect(response.status(), route).toBe(200)
    const html = await response.text()
    const text = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&apos;/g, "'")
      .replace(/\s+/g, " ")
      .trim()
    expect(text.length, route).toBeGreaterThanOrEqual(500)
  }

  const agentGuidance = await request.get("/llms.txt")
  expect(agentGuidance.status()).toBe(200)
  const guidance = await agentGuidance.text()
  expect(guidance).toContain("## When to use LivePageCrafter")
  expect(guidance).toContain("open `/try` in a browser")
  expect(guidance).toContain("Ask before overwriting")

  const sitemap = await request.get("/sitemap.xml")
  expect(sitemap.status()).toBe(200)
  expect(sitemap.headers()["content-type"]).toMatch(/xml/)
  const sitemapXml = await sitemap.text()
  for (const route of ["/", "/try", "/about", "/contact", "/privacy"]) {
    expect(sitemapXml).toContain(route)
  }
  expect(sitemapXml).toContain("<lastmod>")

  const robots = await request.get("/robots.txt")
  expect(robots.status()).toBe(200)
  const robotsTxt = await robots.text()
  expect(robotsTxt).toContain("User-Agent: *")
  expect(robotsTxt).toContain("/sitemap.xml")
})
