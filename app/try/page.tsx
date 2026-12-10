import type { Metadata } from "next"
import BuilderPage from "./builder-page"

export const metadata: Metadata = {
  title: "Visual Page Builder",
  description:
    "Create responsive web pages in the LivePageCrafter visual page builder. Start from a page template, arrange design components, preview different screen sizes, and export your work.",
  alternates: {
    canonical: "/try",
  },
}

export default function BuilderPageRoute() {
  return (
    <>
      <noscript>
        <main className="min-h-screen bg-background px-6 py-16 text-foreground">
          <article className="mx-auto max-w-3xl space-y-5">
            <h1 className="text-4xl font-semibold tracking-tight">
              LivePageCrafter visual page builder
            </h1>
            <p className="text-lg leading-8 text-muted-foreground">
              LivePageCrafter is a free drag-and-drop page builder for creating responsive web
              pages. Start with a blank canvas or choose a page template, then arrange reusable
              design components and refine the content, spacing, typography, colors, and layout
              without writing the page by hand.
            </p>
            <h2 className="text-2xl font-semibold tracking-tight">Create and export a page</h2>
            <p className="leading-7 text-muted-foreground">
              The visual editor includes page templates, reusable components, undo and redo
              history, and previews for desktop, tablet, and mobile screen sizes. Save a draft as
              JSON or shortcode, or export a standalone HTML page to host elsewhere. LivePageCrafter
              runs in your browser and does not require an account. JavaScript is required to edit
              a page; enable it to open the interactive builder.
            </p>
            <h2 className="text-2xl font-semibold tracking-tight">Project information</h2>
            <p className="leading-7 text-muted-foreground">
              Read more about <a className="underline underline-offset-4" href="/about">LivePageCrafter</a>,
              review the <a className="underline underline-offset-4" href="/privacy">privacy overview</a>,
              or visit the <a className="underline underline-offset-4" href="/contact">contact page</a>.
              Agent instructions are available at <a className="underline underline-offset-4" href="/llms.txt">/llms.txt</a>.
            </p>
          </article>
        </main>
      </noscript>
      <BuilderPage />
    </>
  )
}
