import { NextResponse, type NextRequest } from "next/server"

const markdownHomePage = `# LivePageCrafter — Visual Page Builder

LivePageCrafter is a free drag-and-drop page builder for creating responsive web pages with reusable design components. Start with a template or blank canvas, arrange page sections, edit content and styles, and preview the result at different screen sizes.

The browser-based editor supports page templates, data sources, undo and redo, and export to JSON, shortcode, or standalone HTML. No account is required. LivePageCrafter is designed for people drafting landing pages, portfolios, event pages, and similar focused web experiences.

- [Open the builder](/try)
- [About LivePageCrafter](/about)
- [Contact](/contact)
- [Privacy overview](/privacy)
- [Agent guidance](/llms.txt)
- [Sitemap](/sitemap.xml)
`

function acceptsMarkdown(accept: string | null): boolean {
  if (!accept) return false

  return accept.split(",").some((mediaRange) => {
    const [mediaType, ...parameters] = mediaRange.trim().split(";")
    if (mediaType.toLowerCase() !== "text/markdown") return false

    const quality = parameters
      .map((parameter) => parameter.trim())
      .find((parameter) => parameter.toLowerCase().startsWith("q="))
    if (!quality) return true

    const value = Number(quality.slice(2))
    return Number.isFinite(value) && value > 0
  })
}

function isKnownPage(pathname: string): boolean {
  return ["/", "/try", "/about", "/contact", "/privacy"].includes(pathname)
    || /^\/preview\/[^/]+$/.test(pathname)
    || /^\/preview\/(?:page-templates|component-templates)\/[^/]+$/.test(pathname)
}

function markdownNotFound(origin: string): string {
  return `# LivePageCrafter page not found

The requested LivePageCrafter page does not exist.

- [LivePageCrafter home](${origin}/)
- [Sitemap](${origin}/sitemap.xml)
- [Agent guidance](${origin}/llms.txt)
`
}

function appendVaryAccept(response: NextResponse): NextResponse {
  const vary = response.headers.get("Vary")
  if (vary?.split(",").some((value) => value.trim() === "*")) return response

  const values = (vary ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)

  if (!values.some((value) => value.toLowerCase() === "accept")) {
    values.push("Accept")
  }

  response.headers.set("Vary", values.join(", "))
  return response
}

export function middleware(request: NextRequest) {
  const isDocumentRequest = request.method === "GET" || request.method === "HEAD"
  const wantsMarkdown = isDocumentRequest && acceptsMarkdown(request.headers.get("accept"))

  if (wantsMarkdown && request.nextUrl.pathname === "/") {
    return new Response(request.method === "HEAD" ? null : markdownHomePage, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        Vary: "Accept",
      },
    })
  }

  if (wantsMarkdown && !isKnownPage(request.nextUrl.pathname)) {
    return new Response(
      request.method === "HEAD" ? null : markdownNotFound(request.nextUrl.origin),
      {
        status: 404,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          Vary: "Accept",
        },
      },
    )
  }

  const response = NextResponse.next()
  if (isDocumentRequest && request.headers.get("rsc") !== "1") {
    return appendVaryAccept(response)
  }

  return response
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.).*)"],
}
