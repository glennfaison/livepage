import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { ToolbarSettingsPopover } from "@/client/features/page-builder/toolbar-settings-popover"
import { Button } from "@/client/components/ui/button"
import { developerContactMailto } from "@/shared/features/site-contact"

describe("ToolbarSettingsPopover contact action", () => {
  it("offers a Contact the developer mailto link that also closes the popover", async () => {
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
    expect(link).toHaveAttribute("href", developerContactMailto)

    // jsdom cannot follow a mailto: link, so stop the navigation and check the popover closes.
    link.addEventListener("click", (event) => event.preventDefault())
    await userEvent.click(link)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
