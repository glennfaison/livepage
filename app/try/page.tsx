import type { Metadata } from "next"
import BuilderPage from "./builder-page"

export const metadata: Metadata = {
  title: "Visual Page Builder",
  description:
    "Create responsive web pages in LivePage's visual page builder. Start from a page template, arrange design components, preview different screen sizes, and export your work.",
  alternates: {
    canonical: "/try",
  },
}

export default function BuilderPageRoute() {
  return (
    <>
      <BuilderPage />
      <section className="border-t bg-muted/30 px-6 py-12">
        <div className="mx-auto max-w-3xl space-y-4">
          <h2 className="text-2xl font-semibold tracking-tight">
            About the LivePage visual page builder
          </h2>
          <p className="leading-7 text-muted-foreground">
            LivePage is a visual page builder for creating focused, responsive web pages without
            having to write the layout by hand. Start with a blank canvas or choose a page template,
            then arrange reusable design components and adjust their content, spacing, typography,
            colors, and responsive behavior in the editor.
          </p>
          <p className="leading-7 text-muted-foreground">
            Switch between edit and preview modes to review a page at desktop, tablet, and mobile
            sizes. Your work can be saved as JSON or shortcode, or exported as a standalone HTML
            page. The builder runs in your browser and does not require an account. Learn about the
            project on the <a className="underline underline-offset-4" href="/about">About page</a>,
            or read the <a className="underline underline-offset-4" href="/llms.txt">agent guidance</a>.
          </p>
        </div>
      </section>
    </>
  )
}
