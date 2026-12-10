import type { Metadata } from "next"
import { PublicPageLayout } from "@/app/public-page-layout"

export const metadata: Metadata = {
  title: "Privacy",
  description: "A factual overview of data handling in the LivePageCrafter web app and its optional features.",
  alternates: {
    canonical: "/privacy",
  },
}

export default function PrivacyPage() {
  return (
    <PublicPageLayout title="LivePageCrafter privacy overview">
      <p className="text-lg leading-8 text-muted-foreground">
        This page describes data handling in the LivePageCrafter web app. LivePageCrafter is an early-development
        project and does not require an account. This overview is informational and does not replace
        the privacy notices of services you choose to connect or use.
      </p>
      <h2 className="pt-3 text-xl font-semibold">Pages and browser storage</h2>
      <p className="leading-7">
        The editor saves page state and selected preferences in your browser&apos;s local storage so
        work can be restored in that browser. Exported JSON, shortcode, or HTML files are created
        when you choose an export action. Data sources you configure may send requests from your
        browser to the endpoints you select; those services handle requests under their own privacy
        terms.
      </p>
      <h2 className="pt-3 text-xl font-semibold">Analytics and diagnostics</h2>
      <p className="leading-7">
        When configured and enabled for a deployment, LivePageCrafter uses PostHog for product analytics,
        error reporting, and session replay, as well as Vercel Analytics and Speed Insights for
        page-view and performance measurements. Session replay is configured to mask all input
        values and page text. The project does not intentionally send full page trees or canvas
        text as analytics events. Deployment operators can disable observability with the
        <code className="mx-1 rounded bg-muted px-1">NEXT_PUBLIC_OBSERVABILITY_ENABLED=0</code>
        setting.
      </p>
      <h2 className="pt-3 text-xl font-semibold">Optional connected features</h2>
      <p className="leading-7">
        The page assistant is disabled unless enabled by the deployment. If available and used,
        the prompt and a bounded description of the current design may be sent to the AI provider
        configured by that deployment. The optional LinkedIn profile data source uses LinkedIn&apos;s
        OpenID Connect flow; a connected profile is held in an encrypted, HttpOnly cookie that
        expires after eight hours. You can avoid these features if you do not want to send data to
        their providers. See the project README and security policy for implementation details and
        reporting instructions.
      </p>
    </PublicPageLayout>
  )
}
