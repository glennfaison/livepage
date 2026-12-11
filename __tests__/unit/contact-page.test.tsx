/** @jest-environment node */

import { renderToStaticMarkup } from "react-dom/server"
import ContactPage from "@/app/contact/page"
import { siteContactEmail } from "@/app/site-config"

describe("contact page", () => {
  const html = renderToStaticMarkup(<ContactPage />)

  it("publishes the approved contact email as a mailto link", () => {
    expect(html).toContain(`href="mailto:${siteContactEmail}"`)
    expect(html).toContain(`>${siteContactEmail}</a>`)
  })

  it("keeps the issue tracker and the private security route, and says no postal address is published", () => {
    expect(html).toContain("https://github.com/glennfaison/livepage/issues")
    expect(html).toContain("https://github.com/glennfaison/livepage/security/advisories/new")
    expect(html).toContain("does not publish a postal address")
    expect(html).not.toContain("does not publish a support email")
  })
})
