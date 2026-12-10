/** @jest-environment node */
import { NextRequest } from "next/server"
import { POST as matchPost } from "@/app/api/prompt-assist/match/route"
import { POST as draftPost } from "@/app/api/prompt-assist/draft/route"
import { POST as refinePost } from "@/app/api/prompt-assist/refine/route"
import { describePage } from "@/client/features/prompt-assist"
import { clonePageTemplatePages, describePageTemplateCatalog, getPageTemplateById, listTemplateTextFields } from "@/client/features/page-templates"

const originalEnv = { ...process.env }
const originalFetch = global.fetch
const catalog = describePageTemplateCatalog()
const template = getPageTemplateById("landing-page-saas")!
const draftTemplate = {
  name: template.metadata.name,
  description: template.metadata.description,
  fields: listTemplateTextFields(template),
}

beforeEach(() => {
  process.env.NEXT_PUBLIC_PROMPT_ASSIST_ENABLED = "1"
  delete process.env.TYPESAFE_API_KEY
  delete process.env.OPENAI_API_KEY
  process.env.PROMPT_ASSIST_RATE_LIMIT_PER_MINUTE = "0"
  process.env.PROMPT_ASSIST_REFINE_RATE_LIMIT_PER_MINUTE = "0"
  global.fetch = jest.fn().mockRejectedValue(new Error("network must not be used")) as unknown as typeof fetch
})
afterEach(() => {
  process.env = { ...originalEnv }
  global.fetch = originalFetch
  jest.restoreAllMocks()
})

const post = (path: string, ip: string, body: unknown) =>
  new NextRequest(`http://x/api/prompt-assist/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  })

describe("prompt-assist feature flag", () => {
  const requests = () => [
    () => matchPost(post("match", "5.5.5.5", { prompt: "a dark resume", catalog })),
    () => draftPost(post("draft", "5.5.5.5", { prompt: "x", pageTemplate: draftTemplate })),
    () => refinePost(post("refine", "5.5.5.5", { prompt: "x", page: { nodes: [], settings: {} } })),
  ]

  it.each([["unset", undefined], ["empty", ""], ["0", "0"], ["true", "true"]])(
    "answers 404 on every route when the flag is %s, before doing any work",
    async (_label, value) => {
      if (value === undefined) delete process.env.NEXT_PUBLIC_PROMPT_ASSIST_ENABLED
      else process.env.NEXT_PUBLIC_PROMPT_ASSIST_ENABLED = value
      process.env.TYPESAFE_API_KEY = "k"
      process.env.OPENAI_API_KEY = "k"
      for (const send of requests()) {
        const response = await send()
        expect(response.status).toBe(404)
        expect(await response.json()).toEqual({ error: "Not found" })
      }
      expect(global.fetch).not.toHaveBeenCalled()
    },
  )

  it("does not spend rate-limit budget while off, and serves requests once on", async () => {
    process.env.PROMPT_ASSIST_RATE_LIMIT_PER_MINUTE = "1"
    process.env.NEXT_PUBLIC_PROMPT_ASSIST_ENABLED = "0"
    for (let i = 0; i < 3; i += 1) expect((await requests()[0]()).status).toBe(404)

    process.env.NEXT_PUBLIC_PROMPT_ASSIST_ENABLED = "1"
    expect((await requests()[0]()).status).toBe(200)
  })
})

describe("prompt-assist routes", () => {
  it("match reports 'unavailable' when no provider is configured", async () => {
    const response = await matchPost(post("match", "1.1.1.1", { prompt: "a dark resume", catalog }))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ kind: "unavailable" })
  })

  it.each([
    ["match", matchPost, { prompt: "   ", catalog }],
    ["match", matchPost, "not json"],
    ["match", matchPost, { prompt: "x", catalog, clarifications: [1, 2, 3].map((n) => ({ question: `q${n}`, answer: "a" })) }],
    ["draft", draftPost, { prompt: "x" }],
    ["refine", refinePost, { prompt: "x" }],
    ["refine", refinePost, { prompt: "x", page: { nodes: Array.from({ length: 151 }, (_, i) => ({ id: `n${i}`, tag: "row", settings: {} })), settings: {} } }],
  ])("%s rejects an invalid body with 400", async (path, handler, body) => {
    expect((await handler(post(path, "1.1.1.2", body))).status).toBe(400)
  })

  it("rejects duplicate template ids and draft field sources", async () => {
    const duplicateCatalog = [...catalog, catalog[0]]
    const duplicateFields = {
      ...draftTemplate,
      fields: [draftTemplate.fields[0], draftTemplate.fields[0]],
    }

    expect((await matchPost(post("match", "1.1.1.5", { prompt: "x", catalog: duplicateCatalog }))).status).toBe(400)
    expect((await draftPost(post("draft", "1.1.1.6", { prompt: "x", pageTemplate: duplicateFields }))).status).toBe(400)
  })

  it("draft uses bounded client-supplied field metadata and returns no copy without OpenAI", async () => {
    const ok = await draftPost(post("draft", "1.1.1.3", { prompt: "x", pageTemplate: draftTemplate }))
    expect(await ok.json()).toEqual({ values: {}, source: "none" })

    const oversized = { ...draftTemplate, fields: Array.from({ length: 31 }, (_, index) => ({ source: `f${index}`, description: "field" })) }
    expect((await draftPost(post("draft", "1.1.1.3", { prompt: "x", pageTemplate: oversized }))).status).toBe(400)
  })

  it("refine takes a page description and, with no providers, returns done", async () => {
    const page = describePage(clonePageTemplatePages(getPageTemplateById("landing-page-saas")!))
    const response = await refinePost(post("refine", "1.1.1.4", { prompt: "airy", page }))
    expect(await response.json()).toEqual({ satisfaction: null, done: true, edits: [] })
  })

  it("returns 429 with Retry-After past the shared match/draft per-minute limit per client", async () => {
    process.env.PROMPT_ASSIST_RATE_LIMIT_PER_MINUTE = "2"
    const match = (ip: string) => matchPost(post("match", ip, { prompt: "a dark resume", catalog }))
    const draft = (ip: string) => draftPost(post("draft", ip, { prompt: "x", pageTemplate: draftTemplate }))

    // Two match requests exhaust the shared bucket for 9.9.9.9.
    expect((await match("9.9.9.9")).status).toBe(200)
    expect((await match("9.9.9.9")).status).toBe(200)
    const limitedMatch = await match("9.9.9.9")
    expect(limitedMatch.status).toBe(429)
    expect(Number(limitedMatch.headers.get("retry-after"))).toBeGreaterThan(0)

    // Draft shares the same bucket: next request from the same client is also 429.
    const limitedDraft = await draft("9.9.9.9")
    expect(limitedDraft.status).toBe(429)

    // A different client is unaffected.
    expect((await match("8.8.8.8")).status).toBe(200)
    expect((await draft("8.8.8.8")).status).toBe(200)
  })

  it("does not count refine against the match/draft rate-limit bucket", async () => {
    process.env.PROMPT_ASSIST_RATE_LIMIT_PER_MINUTE = "1"
    process.env.PROMPT_ASSIST_REFINE_RATE_LIMIT_PER_MINUTE = "10"
    const page = describePage(clonePageTemplatePages(getPageTemplateById("landing-page-saas")!))

    expect((await matchPost(post("match", "4.4.4.4", { prompt: "a dark resume", catalog }))).status).toBe(200)
    // Match bucket exhausted, but refine uses its own limiter.
    expect((await refinePost(post("refine", "4.4.4.4", { prompt: "airy", page }))).status).toBe(200)
    // Draft shares the match bucket and is limited.
    expect((await draftPost(post("draft", "4.4.4.4", { prompt: "x", pageTemplate: draftTemplate }))).status).toBe(429)
  })

  it("never leaks provider or internal errors to the client", async () => {
    process.env.TYPESAFE_API_KEY = "k"
    jest.spyOn(console, "error").mockImplementation(() => undefined)
    jest.spyOn(console, "warn").mockImplementation(() => undefined)
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => { throw new Error("secret-detail") } }) as unknown as typeof fetch
    const response = await matchPost(post("match", "7.7.7.7", { prompt: "a dark resume", catalog }))
    expect(JSON.stringify(await response.json())).not.toContain("secret-detail")
  })
})
