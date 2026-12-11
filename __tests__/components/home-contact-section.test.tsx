import { render, screen, within } from "@testing-library/react"
import Home from "@/app/page"
import { developerContactUrl } from "@/shared/features/site-contact"

describe("Landing page contact section", () => {
  it("has a labelled contact section that opens GitHub in a new tab and links to the contact page", () => {
    const { container } = render(<Home />)

    const section = container.querySelector("section#contact") as HTMLElement
    expect(section).not.toBeNull()
    expect(section).toHaveAttribute("aria-labelledby", "contact-heading")
    expect(screen.getByRole("heading", { level: 2, name: /questions, feedback, or a bug to report/i })).toHaveAttribute(
      "id",
      "contact-heading",
    )

    const inSection = within(section)
    const contact = inSection.getByRole("link", { name: /contact the developer/i })
    expect(contact).toHaveAttribute("href", developerContactUrl)
    expect(contact).toHaveAttribute("target", "_blank")
    expect(contact.getAttribute("rel")).toContain("noopener")
    expect(inSection.getByRole("link", { name: /how to reach us/i })).toHaveAttribute("href", "/contact")
  })

  it("publishes no email address in the section", () => {
    const { container } = render(<Home />)
    const section = container.querySelector("section#contact") as HTMLElement

    expect(section.querySelector('a[href^="mailto:"]')).toBeNull()
    expect(section.textContent).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.-]+/)
  })

  it("links to the section from the header and keeps the footer contact page link", () => {
    render(<Home />)

    const contactLinks = screen.getAllByRole("link", { name: "Contact" })
    expect(contactLinks.map((link) => link.getAttribute("href")).sort()).toEqual(["#contact", "/contact"])
  })
})
