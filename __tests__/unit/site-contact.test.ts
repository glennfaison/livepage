/** @jest-environment node */

import { developerContactUrl } from "@/shared/features/site-contact"

describe("site contact", () => {
  it("sends people to GitHub's issue chooser, since blank issues are disabled", () => {
    const url = new URL(developerContactUrl)

    expect(url.origin).toBe("https://github.com")
    expect(url.pathname).toBe("/glennfaison/livepage/issues/new/choose")
  })

  it("publishes no email address or phone number", () => {
    expect(developerContactUrl).not.toMatch(/mailto:|@|tel:/)
  })
})
