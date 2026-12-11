import { renderHook } from "@testing-library/react"
import { useActionCommands } from "@/client/features/command-palette/use-action-commands"
import type { AppState } from "@/client/features/types"
import { developerContactMailto } from "@/shared/features/site-contact"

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
  it("is listed under Actions and findable by contact, email, feedback and bug", () => {
    const command = commands().find((item) => item.id === "action-contact-developer")

    expect(command).toMatchObject({ group: "Actions", label: "Contact the developer" })
    expect(command?.keywords).toEqual(expect.arrayContaining(["contact", "email", "feedback", "bug"]))
  })

  it("opens the developer's mailto link when selected", () => {
    const original = window.location
    // @ts-expect-error jsdom's location cannot be spied on, so swap in an observable stand-in.
    delete window.location
    // @ts-expect-error minimal stand-in that records the assigned href.
    window.location = { href: "" }

    try {
      commands().find((item) => item.id === "action-contact-developer")?.onSelect()
      expect(window.location.href).toBe(developerContactMailto)
    } finally {
      window.location = original
    }
  })
})
