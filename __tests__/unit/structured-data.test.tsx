/** @jest-environment node */

import { renderToStaticMarkup } from "react-dom/server"
import { StructuredData } from "@/app/structured-data"

function scripts(env: Record<string, string | undefined>) {
  const html = renderToStaticMarkup(<StructuredData env={env} />)
  return [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((match) => JSON.parse(match[1]))
}

describe("StructuredData", () => {
  it("emits the SoftwareApplication and an Organization with only the name and the contact page by default", () => {
    const [application, organization, ...rest] = scripts({})

    expect(rest).toEqual([])
    expect(application).toMatchObject({ "@type": "SoftwareApplication", name: "LivePageCrafter", offers: { price: "0" } })
    expect(application.keywords).toContain("LivePageCrafter page builder")
    expect(application.publisher).toEqual({ "@id": organization["@id"] })
    expect(organization).toMatchObject({ "@type": "Organization", contactPoint: { url: expect.stringMatching(/\/contact$/) } })
    expect(organization).not.toHaveProperty("email")
    expect(organization).not.toHaveProperty("telephone")
    expect(organization).not.toHaveProperty("address")
  })

  it("adds the Organization and names it as the application's publisher when configured", () => {
    const [application, organization, ...rest] = scripts({
      SITE_ORGANIZATION_NAME: "Example Studio",
      SITE_ORGANIZATION_EMAIL: "hello@example.com",
      SITE_ORGANIZATION_COUNTRY: "US",
    })

    expect(rest).toEqual([])
    expect(organization).toMatchObject({
      "@type": "Organization",
      name: "Example Studio",
      contactPoint: { email: "hello@example.com" },
      address: { "@type": "PostalAddress", addressCountry: "US" },
    })
    expect(application.publisher).toEqual({ "@id": organization["@id"] })
  })
})
