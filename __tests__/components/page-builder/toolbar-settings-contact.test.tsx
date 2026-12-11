import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { ToolbarSettingsPopover } from "@/client/features/page-builder/toolbar-settings-popover"
import { Button } from "@/client/components/ui/button"
import { developerContactUrl } from "@/shared/features/site-contact"

describe("ToolbarSettingsPopover contact action", () => {
  it("offers a Contact the developer link that opens GitHub in a new tab and closes the popover", async () => {
    const onOpenChange = jest.fn()
    render(
      <ToolbarSettingsPopover
        isOpen={true}
        onOpenChange={onOpenChange}
        toolbarLayout="horizontal"
        onToolbarLayoutChange={() => {}}
        pageTitle="Test"
        onPageTitleChange={() => {}}
        pageComponent={{ tag: "page", attributes: { id: "p1" }, children: [] }}
        componentTree={[]}
        dispatch={() => {}}
        promptAssistEnabled={false}
      >
        <Button>Settings</Button>
      </ToolbarSettingsPopover>,
    )

    const link = screen.getByRole("link", { name: /contact the developer/i })
    expect(link).toHaveAttribute("href", developerContactUrl)
    expect(link).toHaveAttribute("target", "_blank")
    expect(link.getAttribute("rel")).toContain("noopener")

    // jsdom cannot open a new tab, so stop the navigation and check the popover closes.
    link.addEventListener("click", (event) => event.preventDefault())
    await userEvent.click(link)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
