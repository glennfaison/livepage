/** @jest-environment node */

import { buildOrganizationJsonLd, serializeJsonLd } from "@/app/organization-schema"

const origin = "https://livepage.example"
const build = (env: Record<string, string | undefined>) => buildOrganizationJsonLd(env, origin)

describe("buildOrganizationJsonLd", () => {
  it("publishes nothing unless an organization name is set", () => {
    expect(build({})).toBeNull()
    expect(build({ SITE_ORGANIZATION_NAME: "   ", SITE_ORGANIZATION_EMAIL: "hi@example.com" })).toBeNull()
  })

  it("emits only the name, site and GitHub repository when nothing else is set", () => {
    expect(build({ SITE_ORGANIZATION_NAME: "Example Studio" })).toEqual({
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": "https://livepage.example/#organization",
      name: "Example Studio",
      url: origin,
      sameAs: ["https://github.com/glennfaison/livepage"],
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

  it("uses the configured contact type and leaves out the contact point without an email or phone", () => {
    expect(
      build({ SITE_ORGANIZATION_NAME: "X", SITE_ORGANIZATION_EMAIL: "a@b.co", SITE_ORGANIZATION_CONTACT_TYPE: "sales" }),
    ).toMatchObject({ contactPoint: { contactType: "sales" } })
    expect(build({ SITE_ORGANIZATION_NAME: "X", SITE_ORGANIZATION_CONTACT_TYPE: "sales" })).not.toHaveProperty("contactPoint")
    expect(build({ SITE_ORGANIZATION_NAME: "X" })).not.toHaveProperty("address")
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
