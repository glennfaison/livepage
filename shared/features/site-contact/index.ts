/**
 * How to reach the developer. The email is the one the owner approved for publication; the site
 * pages, the structured data and the in-app contact actions all read it from here so it is
 * changed in one place. Pure and runtime-neutral (no browser or server APIs).
 */
export const developerContactEmail = "glennfaison@gmail.com"

export const developerContactSubject = "LivePageCrafter feedback"

export const developerContactBody =
  "What happened, or what would you like to see?\n\n" +
  "(Please do not include passwords, API keys or private page content.)"

/** An RFC 6068 `mailto:` URL: percent-encoded subject and body, with CRLF line breaks. */
export function buildContactMailto({
  subject = developerContactSubject,
  body = developerContactBody,
}: { subject?: string; body?: string } = {}): string {
  const query = [
    `subject=${encodeURIComponent(subject)}`,
    `body=${encodeURIComponent(body.replace(/\r?\n/g, "\r\n"))}`,
  ].join("&")

  return `mailto:${developerContactEmail}?${query}`
}

export const developerContactMailto = buildContactMailto()
