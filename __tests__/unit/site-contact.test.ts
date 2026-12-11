/** @jest-environment node */

import {
  buildContactMailto,
  developerContactBody,
  developerContactEmail,
  developerContactMailto,
  developerContactSubject,
} from "@/shared/features/site-contact"

describe("site contact", () => {
  it("builds a mailto URL for the approved email with an encoded subject and body", () => {
    const url = new URL(developerContactMailto)

    expect(url.protocol).toBe("mailto:")
    expect(decodeURIComponent(url.pathname)).toBe(developerContactEmail)
    expect(url.searchParams.get("subject")).toBe(developerContactSubject)
    expect(url.searchParams.get("body")).toBe(developerContactBody.replace(/\n/g, "\r\n"))
  })

  it("encodes spaces as %20 and line breaks as CRLF, as RFC 6068 expects", () => {
    expect(developerContactMailto).not.toContain("+")
    expect(developerContactMailto).not.toContain(" ")
    expect(developerContactMailto).toContain("%0D%0A")
    expect(developerContactMailto).not.toMatch(/%0A(?<!%0D%0A)/)
  })

  it("keeps characters that would end the query or the fragment out of a custom subject and body", () => {
    const url = new URL(buildContactMailto({ subject: "Bug & fix #1?", body: "a=b&c=d" }))

    expect(url.searchParams.get("subject")).toBe("Bug & fix #1?")
    expect(url.searchParams.get("body")).toBe("a=b&c=d")
    expect(url.hash).toBe("")
  })
})
