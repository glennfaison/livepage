import { siteOrganizationName, siteUrl } from "@/app/site-config"

type Env = Record<string, string | undefined>

const githubRepositoryUrl = "https://github.com/glennfaison/livepage"

/**
 * `Organization` structured data for the public site. The name is the one the owner approved in
 * `site-config.ts`, and the only contact published by default is the site's contact page (no email
 * or phone). `SITE_ORGANIZATION_*` environment variables override the name and add an email, a
 * phone, a postal address, a contact type and profile links; every other field is left out unless
 * it is set (and, for an email or a link, looks valid). Never fill in a value the owner has not
 * approved.
 */
export function buildOrganizationJsonLd(env: Env = process.env, origin: string = siteUrl) {
  const read = (key: string) => env[`SITE_ORGANIZATION_${key}`]?.trim() || undefined

  const name = read("NAME") ?? siteOrganizationName
  if (!name) return null

  const rawEmail = read("EMAIL")
  const email = rawEmail && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(rawEmail) ? rawEmail : undefined
  const telephone = read("PHONE")

  const addressFields = {
    streetAddress: read("STREET"),
    addressLocality: read("LOCALITY"),
    addressRegion: read("REGION"),
    postalCode: read("POSTAL_CODE"),
    addressCountry: read("COUNTRY"),
  }
  const hasAddress = Object.values(addressFields).some(Boolean)

  const sameAs = [githubRepositoryUrl, ...(read("SAME_AS")?.split(",") ?? [])]
    .map((value) => value.trim())
    .filter((value) => {
      try {
        return ["http:", "https:"].includes(new URL(value).protocol)
      } catch {
        return false
      }
    })

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${origin}/#organization`,
    name,
    url: origin,
    sameAs: [...new Set(sameAs)],
    ...(email && { email }),
    ...(telephone && { telephone }),
    contactPoint: {
      "@type": "ContactPoint",
      contactType: read("CONTACT_TYPE") ?? "customer support",
      url: `${origin}/contact`,
      ...(email && { email }),
      ...(telephone && { telephone }),
    },
    ...(hasAddress && {
      address: {
        "@type": "PostalAddress",
        ...Object.fromEntries(Object.entries(addressFields).filter(([, value]) => value)),
      },
    }),
  }
}

/** JSON for a `<script type="application/ld+json">` body. `<` is escaped so a value cannot close the tag. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c")
}
