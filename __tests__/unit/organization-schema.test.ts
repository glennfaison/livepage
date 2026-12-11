/** @jest-environment node */

import { buildOrganizationJsonLd, serializeJsonLd } from "@/app/organization-schema"
import { siteContactEmail, siteOrganizationName } from "@/app/site-config"

const origin = "https://livepage.example"
const build = (env: Record<string, string | undefined>) => buildOrganizationJsonLd(env, origin)

describe("buildOrganizationJsonLd", () => {
  it("uses only the approved name and contact email by default, with no phone or address", () => {
    expect(build({})).toEqual({
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": "https://livepage.example/#organization",
      name: siteOrganizationName,
      url: origin,
      sameAs: ["https://github.com/glennfaison/livepage"],
      email: siteContactEmail,
      contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: siteContactEmail },
    })
  })

  it("lets the environment override the approved name and email", () => {
    expect(build({ SITE_ORGANIZATION_NAME: "Example Studio", SITE_ORGANIZATION_EMAIL: "hello@example.com" })).toMatchObject({
      name: "Example Studio",
      email: "hello@example.com",
      contactPoint: { email: "hello@example.com" },
    })
  })

  it("adds contact details and a postal address, each only from the values supplied", () => {
    const organization = build({
      SITE_ORGANIZATION_NAME: "Example Studio",
      SITE_ORGANIZATION_EMAIL: "hello@example.com",
      SITE_ORGANIZATION_PHONE: "+1 555 0100",
      SITE_ORGANIZATION_STREET: "1 Main Street",
      SITE_ORGANIZATION_LOCALITY: "Springfield",
      SITE_ORGANIZATION_COUNTRY: "US",
    })

    expect(organization).toMatchObject({
      email: "hello@example.com",
      telephone: "+1 555 0100",
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "hello@example.com",
        telephone: "+1 555 0100",
      },
      address: {
        "@type": "PostalAddress",
        streetAddress: "1 Main Street",
        addressLocality: "Springfield",
        addressCountry: "US",
      },
    })
    expect(organization?.address).not.toHaveProperty("postalCode")
    expect(organization?.address).not.toHaveProperty("addressRegion")
  })

  it("uses the configured contact type, and a phone alone is enough for a contact point", () => {
    expect(build({ SITE_ORGANIZATION_CONTACT_TYPE: "sales" })).toMatchObject({ contactPoint: { contactType: "sales" } })
    expect(build({ SITE_ORGANIZATION_EMAIL: "bad", SITE_ORGANIZATION_PHONE: "+1 555 0100" })).toMatchObject({
      contactPoint: { telephone: "+1 555 0100" },
    })
    expect(build({})).not.toHaveProperty("address")
    expect(build({})).not.toHaveProperty("telephone")
  })

  it("ignores an invalid email and non-http profile links, and does not repeat a link", () => {
    const organization = build({
      SITE_ORGANIZATION_NAME: "X",
      SITE_ORGANIZATION_EMAIL: "not an email",
      SITE_ORGANIZATION_SAME_AS:
        "https://example.com/x, javascript:alert(1), notaurl, https://github.com/glennfaison/livepage, https://example.com/x",
    })

    expect(organization).not.toHaveProperty("email")
    expect(organization).not.toHaveProperty("contactPoint")
    expect(organization?.sameAs).toEqual(["https://github.com/glennfaison/livepage", "https://example.com/x"])
  })
})

describe("serializeJsonLd", () => {
  it("escapes < so a value cannot close the script tag, and stays valid JSON", () => {
    const value = { name: "</script><script>alert(1)</script>" }
    const text = serializeJsonLd(value)

    expect(text).not.toContain("<")
    expect(JSON.parse(text)).toEqual(value)
  })
})
