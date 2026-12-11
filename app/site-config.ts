import { developerContactEmail } from "@/shared/features/site-contact"

export const siteTitle = "LivePageCrafter — Visual Page Builder"
export const siteDescription =
  "LivePageCrafter is a free visual page builder for creating responsive web pages with reusable design components and exporting HTML, CSS, and JavaScript."
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "https://livepage.app"
export const siteKeywords = [
  "LivePageCrafter page builder",
  "LivePageCrafter drag and drop page builder",
  "visual page builder",
  "drag and drop page builder",
  "HTML export",
  "landing page",
  "no-code web design",
]

/** Public facts the project owner has approved for publication. Change them here, not in the pages. */
export const siteOrganizationName = "LivePageCrafter"
export const siteContactEmail = developerContactEmail
