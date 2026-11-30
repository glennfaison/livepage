import { render, screen, fireEvent } from "@testing-library/react"
import { PageSwitcher } from "@/client/features/page-builder"
import { Toolbar } from "@/client/features/page-builder/toolbar"
import type { AppNode, PageBuilderMode } from "@/client/features/types"

const pages: ReadonlyArray<AppNode> = [
  { tag: "page", attributes: { id: "page-1", title: "Home" }, children: [] },
  { tag: "page", attributes: { id: "page-2", title: "About" }, children: [] },
  { tag: "page", attributes: { id: "page-3" }, children: [] },
]

const routedPages: ReadonlyArray<AppNode> = [
  { tag: "page", attributes: { id: "home", title: "Home", path: "/" }, children: [] },
  { tag: "page", attributes: { id: "about", title: "About", path: "/about" }, children: [] },
  { tag: "page", attributes: { id: "test", title: "Test", path: "/test" }, children: [] },
  { tag: "page", attributes: { id: "nested", title: "Nested", path: "/test/route" }, children: [] },
  { tag: "page", attributes: { id: "other-nested", title: "Other", path: "/test/other" }, children: [] },
]

const baseProps = {
  toolbarMinimized: false,
  setToolbarMinimized: jest.fn(),
  savePage: jest.fn(),
  handleDiscard: jest.fn(),
  pageBuilderMode: "edit" as PageBuilderMode,
  history: [],
  currentHistoryIndex: -1,
  onSelectHistory: jest.fn(),
  onAcceptHistory: jest.fn(),
  onDiscardHistory: jest.fn(),
  historyPreviewIndex: null,
  componentTree: pages,
  pageComponent: pages[0],
  promptAssistEnabled: false,
}

describe("Page switcher", () => {
  it("lists pages by title (or id) from the page title control", async () => {
    render(
      <PageSwitcher
        componentTree={pages}
        activePageId="page-1"
        dispatch={jest.fn()}
        pageTitle="Home"
        onPageTitleChange={jest.fn()}
      />,
    )

    const switcher = screen.getByTestId("page-switcher")
    expect(switcher).toHaveAccessibleName("Switch page: Home")
    expect(switcher).toHaveTextContent("Home")

    fireEvent.click(switcher)
    expect(await screen.findByRole("menuitem", { name: "About" })).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Home" })).toHaveAttribute("aria-current", "page")
  })

  it("dispatches SET_ACTIVE_PAGE when a different page is chosen", async () => {
    const dispatch = jest.fn()
    render(
      <PageSwitcher
        componentTree={pages}
        activePageId="page-1"
        dispatch={dispatch}
        pageTitle="Home"
        onPageTitleChange={jest.fn()}
      />,
    )

    fireEvent.click(screen.getByTestId("page-switcher"))
    await screen.findByRole("menuitem", { name: "About" })
    fireEvent.click(screen.getByText("About"))

    expect(dispatch).toHaveBeenCalledWith({ type: "SET_ACTIVE_PAGE", payload: "page-2" })
  })

  it("groups nested routes under hover-open submenus and selects the full route page", async () => {
    const dispatch = jest.fn()
    render(
      <PageSwitcher
        componentTree={routedPages}
        activePageId="home"
        dispatch={dispatch}
        pageTitle="Home"
        onPageTitleChange={jest.fn()}
      />,
    )

    fireEvent.click(screen.getByTestId("page-switcher"))

    expect(await screen.findByRole("menuitem", { name: "Home" })).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "/about" })).toBeInTheDocument()
    const testRoute = screen.getByRole("menuitem", { name: "/test" })
    expect(screen.queryByRole("menuitem", { name: "Test" })).not.toBeInTheDocument()
    expect(screen.queryByRole("menuitem", { name: "/route" })).not.toBeInTheDocument()

    fireEvent.keyDown(testRoute, { key: "ArrowRight" })

    const nestedRoute = await screen.findByRole("menuitem", { name: "/route" })
    expect(screen.getByRole("menuitem", { name: "Test" })).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "/other" })).toBeInTheDocument()
    fireEvent.click(nestedRoute)

    expect(dispatch).toHaveBeenCalledWith({ type: "SET_ACTIVE_PAGE", payload: "nested" })
  })

  it("updates the label when the active page title changes", () => {
    const { rerender } = render(
      <PageSwitcher
        componentTree={pages}
        activePageId="page-1"
        dispatch={jest.fn()}
        pageTitle="Home"
        onPageTitleChange={jest.fn()}
      />,
    )
    expect(screen.getByTestId("page-switcher")).toHaveTextContent("Home")

    const updated = [
      { ...pages[0], attributes: { ...pages[0].attributes, title: "Homepage" } },
      ...pages.slice(1),
    ]
    rerender(
      <PageSwitcher
        componentTree={updated}
        activePageId="page-1"
        dispatch={jest.fn()}
        pageTitle="Homepage"
        onPageTitleChange={jest.fn()}
      />,
    )

    expect(screen.getByTestId("page-switcher")).toHaveTextContent("Homepage")
  })

  it("allows the active page title to be edited on double-click", () => {
    const onPageTitleChange = jest.fn()

    render(
      <PageSwitcher
        componentTree={pages}
        activePageId="page-1"
        dispatch={jest.fn()}
        pageTitle="Home"
        onPageTitleChange={onPageTitleChange}
      />,
    )

    const switcher = screen.getByTestId("page-switcher")
    fireEvent.click(switcher, { detail: 1 })
    fireEvent.click(switcher, { detail: 2 })
    const titleInput = screen.getByRole("textbox", { name: "Page title" })
    fireEvent.change(titleInput, { target: { value: "Homepage" } })
    fireEvent.keyDown(titleInput, { key: "Enter" })

    expect(onPageTitleChange).toHaveBeenCalledWith("Homepage")
  })

  it("allows keyboard users to edit the active page title", () => {
    render(
      <PageSwitcher
        componentTree={pages}
        activePageId="page-1"
        dispatch={jest.fn()}
        pageTitle="Home"
        onPageTitleChange={jest.fn()}
      />,
    )

    fireEvent.keyDown(screen.getByTestId("page-switcher"), { key: "F2" })

    expect(screen.getByRole("textbox", { name: "Page title" })).toBeInTheDocument()
  })

  it("is not rendered inside the floating toolbar", () => {
    render(<Toolbar {...baseProps} />)

    expect(screen.queryByTestId("page-switcher")).not.toBeInTheDocument()
  })
})
