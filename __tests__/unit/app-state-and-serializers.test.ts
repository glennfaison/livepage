/* eslint-disable @typescript-eslint/no-explicit-any */
import { selectCurrentPage } from "@/client/features/app-state"
import { decodeDataSourceSettings, encodeDataSourceSettings } from "@/client/features/data-sources"
import { serializeAppStateAsHtml, serializeAppStateAsJson, serializeAppStateAsShortcode, serializeAppStateAsSelfContainedHtml, deserializeAppStateFromJson, deserializeAppStateFromShortcode } from "@/client/features/serializers"
import { validateImportedFile } from "@/client/features/page-builder"
import type { AppNode } from "@/client/features/types"

describe("app-state selectors and serializers", () => {
  const appState = {
    componentTree: [
      {
        tag: "page",
        attributes: { id: "page-1", title: "Home <Page>" },
        children: [
          {
            tag: "paragraph",
            attributes: { id: "paragraph-1" },
            children: ["Hello <script>alert(1)</script>"],
          },
        ],
      },
    ],
    activePage: "page-1",
  }

  it("selects the active page and falls back to the first page", () => {
    expect(selectCurrentPage(appState as any)?.attributes.id).toBe("page-1")
    expect(selectCurrentPage({ ...appState, activePage: "missing" } as any)?.attributes.id).toBe("page-1")
  })

  it("serializes and deserializes json without changing the tree", () => {
    const json = serializeAppStateAsJson(appState.componentTree as any)
    expect(deserializeAppStateFromJson(json)).toEqual(appState.componentTree)
  })

  it("rejects invalid json payloads", () => {
    expect(() => deserializeAppStateFromJson(JSON.stringify([{ tag: "unknown", attributes: {}, children: [] }]))).toThrow("Invalid component tag")
  })

  it("serializes and deserializes shortcode without changing the tree", () => {
    const shortcode = serializeAppStateAsShortcode(appState.componentTree as any)
    expect(deserializeAppStateFromShortcode(shortcode)).toEqual(appState.componentTree)
  })

  it("round-trips attribute values containing double quotes through shortcode", () => {
    const treeWithQuotes = [
      {
        tag: "page",
        attributes: { id: "page-1", title: 'He said "hi"', alt: 'She said "bye"' },
        children: [
          {
            tag: "paragraph",
            attributes: { id: "paragraph-1" },
            children: ['Text with "quotes" inside'],
          },
        ],
      },
    ]
    const shortcode = serializeAppStateAsShortcode(treeWithQuotes as any)
    expect(deserializeAppStateFromShortcode(shortcode)).toEqual(treeWithQuotes)
  })

  it("rejects invalid shortcode payloads", () => {
    expect(() => deserializeAppStateFromShortcode("[unknown]content[/unknown]")).toThrow("Invalid component tag")
  })

  it("validates import files before parsing", () => {
    const jsonFile = new File(["{}"], "page.json", { type: "application/json" })
    expect(() => validateImportedFile(jsonFile, "json")).not.toThrow()

    const wrongExtension = new File(["{}"], "page.txt", { type: "text/plain" })
    expect(() => validateImportedFile(wrongExtension, "json")).toThrow("valid JSON file")

    const emptyFile = new File([], "empty.json", { type: "application/json" })
    expect(() => validateImportedFile(emptyFile, "json")).toThrow("empty")
  })

  it("round-trips Unicode data-source settings in browser runtimes", () => {
    const settings = {
      id: "generated-data",
      settings: { generate: ["return { name: 'Zoë 🌱' }"] },
    } as const
    expect(decodeDataSourceSettings(encodeDataSourceSettings(settings))).toEqual(settings)
  })

  it("escapes html output", () => {
    const html = serializeAppStateAsHtml(appState.componentTree as any)
    expect(html).toContain("&lt;Page&gt;")
    expect(html).toContain("\\u003cscript\\u003ealert(1)\\u003c/script\\u003e")
    expect(html).not.toContain("<script>alert(1)</script>")
  })

  it("preserves the page node and its styling in the export payload", () => {
    const children: AppNode[] = [{
      tag: "column",
      attributes: { id: "content-root", "custom-classes": "w-full bg-yellow-300" },
      children: [{ tag: "paragraph", attributes: {}, children: ["Content"] }],
    }]
    const page: AppNode = {
      tag: "page",
      attributes: {
        id: "page-1",
        title: "Exported page",
        "custom-classes": "bg-yellow-300 p-6",
      },
      children,
    }

    const html = serializeAppStateAsHtml([page])
    const data = html.match(/<script id="livepage-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1]

    expect(data).toBeDefined()
    expect(JSON.parse(data!)).toEqual([page])
    expect(html).toContain("<title>Exported page</title>")
  })

  it("includes a Content Security Policy meta tag that restricts external resources", () => {
    const html = serializeAppStateAsHtml(appState.componentTree as any)
    expect(html).toContain('<meta http-equiv="Content-Security-Policy"')
    const csp = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)?.[1]
    expect(csp).toBeDefined()
    expect(csp).toContain("'unsafe-inline'")
    expect(csp).toContain("https://fonts.googleapis.com")
    expect(csp).toContain("https://fonts.gstatic.com")
    expect(csp).toContain("https://esm.sh")
    expect(csp).not.toContain("*")
  })

  it("renders nested component trees through the shared preview runtime", () => {
    const html = serializeAppStateAsHtml([
      {
        tag: "page",
        attributes: { title: "Nested" },
        children: [{
          tag: "row",
          attributes: {},
          children: [{
            tag: "column",
            attributes: {},
            children: [{ tag: "header1", attributes: {}, children: ["Title"] }],
          }],
        }],
      },
    ] as any)

    expect(html).toContain('id="livepage-root"></div>')
    expect(html).toContain("text-4xl font-bold py-2")
    expect(html).not.toContain('<div class="column"><div class="row">')
  })

  it("resolves public image paths against the export origin", () => {
    const html = serializeAppStateAsHtml([
      {
        tag: "page",
        attributes: { title: "Image export" },
        children: [{
          tag: "image",
          attributes: {
            src: "/avatars/ada.svg",
            fallbackSrc: "/page-template-art/portrait.svg",
          },
          children: [],
        }],
      },
    ] satisfies ReadonlyArray<AppNode>, { assetBaseUrl: "https://livepage.example" })

    expect(html).toContain('"src":"https://livepage.example/avatars/ada.svg"')
    expect(html).toContain('"fallbackSrc":"https://livepage.example/page-template-art/portrait.svg"')
  })

  it("exports a browser runtime with the complete serialized tree", () => {
    const html = serializeAppStateAsHtml(appState.componentTree as any)
    expect(html).toContain('type="application/json"')
    expect(html).toContain('id="livepage-root"')
    expect(html).toContain("https://esm.sh/react@19.1.0")
    expect(html).toContain("https://esm.sh/react-dom@19.1.0/client")
    expect(html).toContain('new Function("data"')
    expect(html).toContain("__datasource__")
    expect(html).not.toContain("const browserRuntime")
  })

  it("exports a self-contained file with inlined css, embedded images, and no external runtime", async () => {
    const tree = [
      {
        tag: "page",
        attributes: { title: "Offline", favicon: "/favicon.svg" },
        children: [{
          tag: "image",
          attributes: { src: "/avatars/ada.svg", fallbackSrc: "https://cdn.example/missing.png" },
          children: [],
        }],
      },
    ] satisfies ReadonlyArray<AppNode>

    const html = await serializeAppStateAsSelfContainedHtml(tree, {
      assetBaseUrl: "https://livepage.example",
      fetchAsset: async (url) => {
        if (url === "https://livepage.example/avatars/ada.svg" || url === "https://livepage.example/favicon.svg") {
          const bytes = Buffer.from("<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>")
          return {
            ok: true,
            headers: { get: () => "image/svg+xml" },
            arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
          }
        }
        return {
          ok: false,
          headers: { get: () => null },
          arrayBuffer: async () => new ArrayBuffer(0),
        }
      },
    })

    const head = html.slice(0, html.indexOf("</head>"))
    expect(html).toContain('data-livepage-export="self-contained"')
    expect(html).toContain("data:image/svg+xml;base64,")
    expect(html).toContain("ui-sans-serif, system-ui, sans-serif")
    expect(head).not.toContain("https://esm.sh/")
    expect(head).not.toContain("fonts.googleapis.com")
    expect(head).not.toContain("fonts.gstatic.com")
    expect(html).not.toContain("https://livepage.example/avatars/ada.svg")
    expect(html).toContain("https://cdn.example/missing.png")
    expect(html).toContain("<style>")
  })
})

describe("page path attribute", () => {
  it("round-trips a path attribute through JSON and shortcode, and accepts a page without one", () => {
    const withPath: AppNode[] = [
      { tag: "page", attributes: { id: "page-1", title: "About", path: "/about" }, children: [] },
    ]
    const withoutPath: AppNode[] = [
      { tag: "page", attributes: { id: "page-1", title: "Home" }, children: [] },
    ]

    const jsonRound = deserializeAppStateFromJson(serializeAppStateAsJson(withPath))
    expect(jsonRound[0].attributes.path).toBe("/about")

    const shortcodeRound = deserializeAppStateFromShortcode(serializeAppStateAsShortcode(withPath))
    expect(shortcodeRound[0].attributes.path).toBe("/about")

    const noPathJson = deserializeAppStateFromJson(serializeAppStateAsJson(withoutPath))
    expect(noPathJson[0].attributes.path).toBeUndefined()

    const noPathShortcode = deserializeAppStateFromShortcode(serializeAppStateAsShortcode(withoutPath))
    expect(noPathShortcode[0].attributes.path).toBeUndefined()
  })
})
