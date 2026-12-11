import { buildOrganizationJsonLd, serializeJsonLd } from "@/app/organization-schema"
import { siteDescription, siteKeywords, siteUrl } from "@/app/site-config"

/**
 * The site's JSON-LD. The `SoftwareApplication` script is always present. The `Organization` script
 * appears only when the owner has configured `SITE_ORGANIZATION_*` (see `.env.example`), and then
 * the application names it as its publisher.
 */
export function StructuredData({ env = process.env }: Readonly<{ env?: Record<string, string | undefined> }>) {
  const organization = buildOrganizationJsonLd(env)

  const application = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "LivePageCrafter",
    applicationCategory: "DesignApplication",
    operatingSystem: "Web",
    description: siteDescription,
    url: siteUrl,
    keywords: siteKeywords,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    ...(organization && { publisher: { "@id": organization["@id"] } }),
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(application) }} />
      {organization && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(organization) }} />
      )}
    </>
  )
}
