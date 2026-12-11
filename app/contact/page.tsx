import type { Metadata } from "next"
import { PublicPageLayout } from "@/app/public-page-layout"
import { siteContactEmail } from "@/app/site-config"

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the LivePageCrafter project by email or through its public GitHub issue tracker.",
  alternates: {
    canonical: "/contact",
  },
}

export default function ContactPage() {
  return (
    <PublicPageLayout title="Contact LivePageCrafter">
      <p className="text-lg leading-8 text-muted-foreground">
        LivePageCrafter is an early-development, open-source project maintained through GitHub. You
        can reach the maintainer by email at{" "}
        <a className="underline underline-offset-4" href={`mailto:${siteContactEmail}`}>
          {siteContactEmail}
        </a>
        . The project does not publish a postal address, and GitHub is the public channel for
        questions and project feedback.
      </p>
      <p className="leading-7">
        For a bug report or feature suggestion, visit the{" "}
        <a
          className="underline underline-offset-4"
          href="https://github.com/glennfaison/livepage/issues"
        >
          LivePageCrafter issue tracker
        </a>
        . Search existing issues first, then include what you expected, what happened, and the
        browser and operating system you used. If a problem is reproducible, a short sequence of
        steps helps maintainers investigate it. Do not include passwords, API keys, private page
        content, or other sensitive information in a public issue.
      </p>
      <p className="leading-7">
        Security vulnerabilities should not be reported in a public issue. Use GitHub&apos;s{" "}
        <a
          className="underline underline-offset-4"
          href="https://github.com/glennfaison/livepage/security/advisories/new"
        >
          private vulnerability reporting form
        </a>{" "}
        instead, as described in the project&apos;s security policy. General product support and
        suggestions belong in the issue tracker; private reporting is reserved for security
        concerns.
      </p>
    </PublicPageLayout>
  )
}
