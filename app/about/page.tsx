import type { Metadata } from "next"
import { PublicPageLayout } from "@/app/public-page-layout"

export const metadata: Metadata = {
  title: "About",
  description: "Learn about LivePageCrafter, an open-source visual page builder for making and exporting responsive web pages.",
  alternates: {
    canonical: "/about",
  },
}

export default function AboutPage() {
  return (
    <PublicPageLayout title="About LivePageCrafter">
      <p className="text-lg leading-8 text-muted-foreground">
        LivePageCrafter is an early-development visual page builder. It is designed to help people turn an
        idea into a responsive web page by composing reusable design components in a browser-based
        editor, rather than starting with a blank code file.
      </p>
      <p className="leading-7">
        You can begin with a blank page or a bundled page template, then edit text, images, layout,
        colors, spacing, and other component settings. Preview the page at desktop, tablet, and
        mobile sizes while you work. The editor includes undo and redo history, page import and
        export, and optional data sources that can connect components to external information.
      </p>
      <p className="leading-7">
        When a page is ready, export it as JSON, shortcode, or standalone HTML so the work is not
        locked to the editor. LivePageCrafter does not require an account to use the builder. The project
        is distributed under the MIT license and is available in its{" "}
        <a
          className="underline underline-offset-4"
          href="https://github.com/glennfaison/livepage"
        >
          public source repository
        </a>
        . The software is in active early development, so formats and interfaces may change.
      </p>
      <p className="leading-7">
        Open the <a className="underline underline-offset-4" href="/try">visual page builder</a> to
        explore it, or use the Contact page to report a problem or suggest an improvement.
      </p>
    </PublicPageLayout>
  )
}
