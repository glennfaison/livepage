/** @jest-environment node */

import { renderToStaticMarkup } from "react-dom/server"
import ContactPage from "@/app/contact/page"

describe("contact page", () => {
  const html = renderToStaticMarkup(<ContactPage />)

  it("publishes no email address, mailto link or phone number", () => {
    expect(html).not.toContain("mailto:")
    expect(html).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.-]+/)
    expect(html).not.toContain("tel:")
  })

  it("points to the issue tracker and the private security route, and says no email or postal address is published", () => {
    expect(html).toContain("https://github.com/glennfaison/livepage/issues")
    expect(html).toContain("https://github.com/glennfaison/livepage/security/advisories/new")
    expect(html).toContain("does not publish a support email address or postal address")
  })
})
