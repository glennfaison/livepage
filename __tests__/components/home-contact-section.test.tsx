import { render, screen, within } from "@testing-library/react"
import Home from "@/app/page"
import { developerContactEmail, developerContactMailto } from "@/shared/features/site-contact"

describe("Landing page contact section", () => {
  it("has a labelled contact section with the email and a GitHub issues link", () => {
    const { container } = render(<Home />)

    const section = container.querySelector("section#contact") as HTMLElement
    expect(section).not.toBeNull()
    expect(section).toHaveAttribute("aria-labelledby", "contact-heading")
    expect(screen.getByRole("heading", { level: 2, name: /questions, feedback, or a bug to report/i })).toHaveAttribute(
      "id",
      "contact-heading",
    )

    const inSection = within(section)
    expect(inSection.getByRole("link", { name: developerContactEmail })).toHaveAttribute("href", developerContactMailto)
    expect(inSection.getByRole("link", { name: /email the developer/i })).toHaveAttribute("href", developerContactMailto)
    expect(inSection.getByRole("link", { name: /open a github issue/i })).toHaveAttribute(
      "href",
      "https://github.com/glennfaison/livepage/issues",
    )
  })

  it("links to the section from the header and keeps the footer contact page link", () => {
    render(<Home />)

    const contactLinks = screen.getAllByRole("link", { name: "Contact" })
    expect(contactLinks.map((link) => link.getAttribute("href")).sort()).toEqual(["#contact", "/contact"])
  })
})
