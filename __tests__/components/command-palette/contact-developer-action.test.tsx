import { renderHook } from "@testing-library/react"
import { useActionCommands } from "@/client/features/command-palette/use-action-commands"
import type { AppState } from "@/client/features/types"
import { developerContactUrl } from "@/shared/features/site-contact"

jest.mock("@/client/components/ui/use-toast", () => ({ toast: jest.fn() }))

const noop = () => {}
const state = { history: [], currentHistoryIndex: 0, pageBuilderMode: "edit" } as unknown as AppState

function commands() {
  const { result } = renderHook(() =>
    useActionCommands({
      state,
      dispatch: noop,
      handleDiscardWithConfirmation: noop,
      onSaveAsJson: noop,
      onSaveAsShortcode: noop,
      onSaveAsHtml: noop,
      onImportJson: noop,
      onImportShortcode: noop,
      onDuplicatePage: noop,
      onOpenChange: noop,
      setShortcutsOpen: noop,
      isSavingJson: false,
      isSavingShortcode: false,
      isSavingHtml: false,
      isLoadingJson: false,
      isLoadingShortcode: false,
      runValidation: noop,
    }),
  )
  return result.current
}

describe("command palette: Contact the developer", () => {
  it("is listed under Actions and findable by contact, feedback, bug and github", () => {
    const command = commands().find((item) => item.id === "action-contact-developer")

    expect(command).toMatchObject({ group: "Actions", label: "Contact the developer" })
    expect(command?.keywords).toEqual(expect.arrayContaining(["contact", "feedback", "bug", "github"]))
  })

  it("opens the GitHub issue chooser in a new tab, without giving the page access to this one", () => {
    const open = jest.spyOn(window, "open").mockImplementation(() => null)

    try {
      commands().find((item) => item.id === "action-contact-developer")?.onSelect()
      expect(open).toHaveBeenCalledWith(developerContactUrl, "_blank", "noopener,noreferrer")
    } finally {
      open.mockRestore()
    }
  })
})
