/** @jest-environment node */

import { renderToStaticMarkup } from "react-dom/server"
import { StructuredData } from "@/app/structured-data"

function scripts(env: Record<string, string | undefined>) {
  const html = renderToStaticMarkup(<StructuredData env={env} />)
  return [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((match) => JSON.parse(match[1]))
}

describe("StructuredData", () => {
  it("emits only the SoftwareApplication by default, as before", () => {
    const [application, ...rest] = scripts({})

    expect(rest).toEqual([])
    expect(application).toMatchObject({ "@type": "SoftwareApplication", name: "LivePageCrafter", offers: { price: "0" } })
    expect(application.keywords).toContain("LivePageCrafter page builder")
    expect(application).not.toHaveProperty("publisher")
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
