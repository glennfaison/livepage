/**
 * The public routes of the site, in one place. The sitemap lists `publicPaths`, and the
 * Markdown-negotiating middleware uses `isKnownPage` to tell a real page from a 404, so a page
 * added to `app/` has to be added here too (`__tests__/unit/site-routes.test.ts` fails if not).
 */
export const publicPaths = ["/", "/try", "/about", "/contact", "/privacy"] as const

/** Dynamic preview routes: any id matches here; the page itself says when an id is unknown. */
const previewPatterns = [
  /^\/preview\/[^/]+$/,
  /^\/preview\/(?:page-templates|component-templates)\/[^/]+$/,
]

export function isKnownPage(pathname: string): boolean {
  return (publicPaths as readonly string[]).includes(pathname)
    || previewPatterns.some((pattern) => pattern.test(pathname))
}
