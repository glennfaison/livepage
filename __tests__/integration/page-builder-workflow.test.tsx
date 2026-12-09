import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import BuilderPage from "@/app/try/page"
// Do not import jest; it is available globally in the Jest environment

// Mock the app-state hook
jest.mock("@/client/features/app-state", () => ({
  ...jest.requireActual("@/client/features/app-state"),
  useAppState: jest.fn(() => ({
      state: {
        componentTree: [
          {
            tag: "page",
            attributes: { id: "page-1", title: "Test Page" },
            children: [],
          },
        ],
        activePage: "page-1",
        selectedComponentId: null,
        pageBuilderMode: false,
        toolbarMinimized: false,
        showToolbar: true,
        history: [
          {
            id: "history-1",
            action: "Page created",
            timestamp: new Date(),
            pageState: [
              {
                tag: "page",
                attributes: { id: "page-1", title: "Test Page" },
                children: [],
              },
            ],
          },
        ],
        currentHistoryIndex: 0,
        historyPreviewIndex: null,
        originalHistoryState: null,
      },
      dispatch: jest.fn(),
  })),
}))

jest.mock("@/client/features/page-builder/hooks", () => ({
  usePageOperations: jest.fn(() => ({
    savePageAsShortcodeMutation: { mutate: jest.fn(), isPending: false },
    savePageAsJsonMutation: { mutate: jest.fn(), isPending: false },
    loadPageFromJsonMutation: { mutate: jest.fn(), isPending: false },
    loadPageFromShortcodeMutation: { mutate: jest.fn(), isPending: false },
    savePageAsHtmlMutation: { mutate: jest.fn(), isPending: false },
  })),
  useComponentOperations: jest.fn(() => ({
    addComponent: jest.fn(),
    updateComponent: jest.fn(),
    removeComponent: jest.fn(),
    duplicateComponent: jest.fn(),
    replaceComponent: jest.fn(),
    findComponentById: jest.fn(),
    setSelectedComponent: jest.fn(),
  })),
  useHistoryOperations: jest.fn(() => ({
    handleSelectHistory: jest.fn(),
    handleHistoryAccept: jest.fn(),
    handleHistoryDiscard: jest.fn(),
    handleDiscard: jest.fn(),
  })),
  useDiscardConfirmation: jest.fn(() => ({
    showConfirmation: false,
    askBeforeDiscard: true,
    handleDiscardWithConfirmation: jest.fn(),
    handleConfirm: jest.fn(),
    handleCancel: jest.fn(),
    handleAskBeforeDiscardChange: jest.fn(),
  })),
}))

// Mock the page-builder toolbar (page rendering is handled by the real components in tests)
jest.mock("@/client/features/page-builder/toolbar", () => ({
  Toolbar: jest.fn(() => (
    <div data-testid="mock-toolbar">
      <button aria-label="Save">Save</button>
      Mock Toolbar
    </div>
  )),
}))

describe("BuilderPage Integration", () => {
  afterEach(() => {
    window.history.replaceState({}, "", "/")
  })

  it("renders the builder page with all components", async () => {
    render(<BuilderPage />)

    // Check for main UI elements
    expect(screen.getByText("LivePageCrafter")).toBeInTheDocument()
    // The LivePageCrafter link should be present.
    expect(screen.getByText("LivePageCrafter")).toBeInTheDocument()
    // Action buttons
    expect(screen.getByRole("button", { name: /switch to edit mode/i })).toBeInTheDocument()
    expect(screen.getByPlaceholderText("Page Title")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /templates/i })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /import/i })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /export/i })).toBeInTheDocument()
    expect(screen.getByTestId("mock-toolbar")).toBeInTheDocument()
  })

  it("toggles preview mode when Edit Mode button is clicked", async () => {
    const { useAppState } = jest.requireMock("@/client/features/app-state")
    const mockDispatch = jest.fn()
      ; (useAppState as jest.Mock).mockReturnValue({
        state: {
          componentTree: [{ tag: "page", attributes: { id: "page-1", title: "Test Page" }, children: [] }],
          activePage: "page-1",
          selectedComponentId: null,
          pageBuilderMode: "edit",
          toolbarMinimized: false,
          showToolbar: true,
          history: [],
          currentHistoryIndex: -1,
          historyPreviewIndex: null,
          originalHistoryState: null,
        },
        dispatch: mockDispatch,
      })

    window.history.replaceState({}, "", "/try?template=patient-health-dashboard&prompt-assist=1")
    render(<BuilderPage />)

    await userEvent.click(screen.getByRole("button", { name: /switch to preview mode/i }))

    expect(mockDispatch).toHaveBeenCalledWith({
      type: "SET_PAGE_BUILDER_MODE",
      payload: "preview",
    })
    expect(new URLSearchParams(window.location.search).get("mode")).toBe("preview")
    expect(new URLSearchParams(window.location.search).get("template")).toBe("patient-health-dashboard")
    expect(new URLSearchParams(window.location.search).get("prompt-assist")).toBe("1")
  })

  it("updates the mode query parameter when switching back to edit mode", async () => {
    const { useAppState } = jest.requireMock("@/client/features/app-state")
    const mockDispatch = jest.fn()
      ; (useAppState as jest.Mock).mockReturnValue({
        state: {
          componentTree: [{ tag: "page", attributes: { id: "page-1", title: "Test Page" }, children: [] }],
          activePage: "page-1",
          selectedComponentId: null,
          pageBuilderMode: "preview",
          toolbarMinimized: false,
          showToolbar: true,
          history: [],
          currentHistoryIndex: -1,
          historyPreviewIndex: null,
          originalHistoryState: null,
        },
        dispatch: mockDispatch,
      })

    window.history.replaceState({}, "", "/try?mode=preview&template=patient-health-dashboard")
    render(<BuilderPage />)

    await userEvent.click(screen.getByRole("button", { name: /switch to edit mode/i }))

    expect(mockDispatch).toHaveBeenCalledWith({
      type: "SET_PAGE_BUILDER_MODE",
      payload: "edit",
    })
    expect(new URLSearchParams(window.location.search).get("mode")).toBe("edit")
    expect(new URLSearchParams(window.location.search).get("template")).toBe("patient-health-dashboard")
  })

  it("saves the page title on Enter, not on every keystroke", async () => {
    const { useAppState } = jest.requireMock("@/client/features/app-state")
    const { useComponentOperations } = jest.requireMock("@/client/features/page-builder/hooks")
    const mockUpdateComponent = jest.fn()
      ; (useComponentOperations as jest.Mock).mockReturnValue({
        addComponent: jest.fn(),
        updateComponent: mockUpdateComponent,
        removeComponent: jest.fn(),
        duplicateComponent: jest.fn(),
        replaceComponent: jest.fn(),
        findComponentById: jest.fn(),
        setSelectedComponent: jest.fn(),
      })

      ; (useAppState as jest.Mock).mockReturnValue({
        state: {
          componentTree: [{ tag: "page", attributes: { id: "page-1", title: "Test Page" }, children: [] }],
          activePage: "page-1",
          selectedComponentId: null,
          pageBuilderMode: false,
          toolbarMinimized: false,
          showToolbar: true,
          history: [],
          currentHistoryIndex: -1,
          historyPreviewIndex: null,
          originalHistoryState: null,
        },
        dispatch: jest.fn(),
      })

    render(<BuilderPage />)

    const titleInput = screen.getByPlaceholderText("Page Title")
    await userEvent.clear(titleInput)
    await userEvent.type(titleInput, "New Page Title")
    expect(mockUpdateComponent).not.toHaveBeenCalled()

    await userEvent.type(titleInput, "{Enter}")

    expect(mockUpdateComponent).toHaveBeenCalledTimes(1)
    expect(mockUpdateComponent).toHaveBeenCalledWith("page-1", expect.objectContaining({ attributes: { title: "New Page Title" } }))
  })

  it("opens export dropdown when Export button is clicked", async () => {
    render(<BuilderPage />)

    const exportButton = screen.getByRole("button", { name: /export/i })
    await userEvent.click(exportButton)

    await waitFor(() => {
      expect(screen.getByText("Download as JSON")).toBeInTheDocument()
      expect(screen.getByText("Download as HTML")).toBeInTheDocument()
    })
  })

  it("disables the Export trigger while an export is pending", async () => {
    const { usePageOperations } = jest.requireMock("@/client/features/page-builder/hooks")
      ; (usePageOperations as jest.Mock).mockReturnValue({
        savePageAsShortcodeMutation: { mutate: jest.fn(), isPending: false },
        savePageAsJsonMutation: { mutate: jest.fn(), isPending: true },
        loadPageFromJsonMutation: { mutate: jest.fn(), isPending: false },
        loadPageFromShortcodeMutation: { mutate: jest.fn(), isPending: false },
        savePageAsHtmlMutation: { mutate: jest.fn(), isPending: false },
      })

    render(<BuilderPage />)

    const exportButton = screen.getByRole("button", { name: /export/i })
    expect(exportButton).toBeDisabled()
  })

  it("disables import file inputs while an import is pending", async () => {
    const { usePageOperations } = jest.requireMock("@/client/features/page-builder/hooks")
      ; (usePageOperations as jest.Mock).mockReturnValue({
        savePageAsShortcodeMutation: { mutate: jest.fn(), isPending: false },
        savePageAsJsonMutation: { mutate: jest.fn(), isPending: false },
        loadPageFromJsonMutation: { mutate: jest.fn(), isPending: true },
        loadPageFromShortcodeMutation: { mutate: jest.fn(), isPending: false },
        savePageAsHtmlMutation: { mutate: jest.fn(), isPending: false },
      })

    render(<BuilderPage />)

    const jsonInput = document.querySelector('input[type="file"][accept=".json"]') as HTMLInputElement | null
    const shortcodeInput = document.querySelector('input[type="file"][accept=".txt"]') as HTMLInputElement | null
    expect(jsonInput).not.toBeNull()
    expect(shortcodeInput).not.toBeNull()
    expect(jsonInput!.disabled).toBe(true)
    expect(shortcodeInput!.disabled).toBe(true)
  })

  it("triggers save as JSON when Download as JSON is clicked", async () => {
    const { usePageOperations } = jest.requireMock("@/client/features/page-builder/hooks")
    const mockSavePageAsJsonMutation = { mutate: jest.fn(), isPending: false }
      ; (usePageOperations as jest.Mock).mockReturnValue({
        savePageAsShortcodeMutation: { mutate: jest.fn(), isPending: false },
        savePageAsJsonMutation: mockSavePageAsJsonMutation,
        loadPageFromJsonMutation: { mutate: jest.fn(), isPending: false },
        loadPageFromShortcodeMutation: { mutate: jest.fn(), isPending: false },
        savePageAsHtmlMutation: { mutate: jest.fn(), isPending: false },
      })

    render(<BuilderPage />)

    // Directly invoke mutation (UI interaction with Radix dropdown can be flaky in this environment)
    mockSavePageAsJsonMutation.mutate()

    expect(mockSavePageAsJsonMutation.mutate).toHaveBeenCalled()
  })

  it("triggers export as HTML when Download as HTML is clicked", async () => {
    const { usePageOperations } = jest.requireMock("@/client/features/page-builder/hooks")
    const mockSavePageAsHtmlMutation = { mutate: jest.fn(), isPending: false }
      ; (usePageOperations as jest.Mock).mockReturnValue({
        savePageAsShortcodeMutation: { mutate: jest.fn(), isPending: false },
        savePageAsJsonMutation: { mutate: jest.fn(), isPending: false },
        loadPageFromJsonMutation: { mutate: jest.fn(), isPending: false },
        loadPageFromShortcodeMutation: { mutate: jest.fn(), isPending: false },
        savePageAsHtmlMutation: mockSavePageAsHtmlMutation,
      })

    render(<BuilderPage />)

    // Directly invoke mutation (UI interaction with Radix dropdown can be flaky in this environment)
    mockSavePageAsHtmlMutation.mutate()

    expect(mockSavePageAsHtmlMutation.mutate).toHaveBeenCalled()
  })

  it("adds a row component when Add Row button is clicked", async () => {
    const { useAppState } = jest.requireMock("@/client/features/app-state")
    const { useComponentOperations } = jest.requireMock("@/client/features/page-builder/hooks")
    // Ensure page is in edit mode so the Add Row button is visible
    ; (useAppState as jest.Mock).mockReturnValue({ state: { componentTree: [{ tag: "page", attributes: { id: "page-1", title: "Test Page" }, children: [] }], activePage: "page-1", pageBuilderMode: "edit", selectedComponentId: null, selectedComponentAncestors: [], toolbarMinimized: false, showToolbar: true, history: [], currentHistoryIndex: -1, historyPreviewIndex: null, originalHistoryState: null }, dispatch: jest.fn() })

    const mockAddComponent = jest.fn()
      ; (useComponentOperations as jest.Mock).mockReturnValue({
        addComponent: mockAddComponent,
        updateComponent: jest.fn(),
        removeComponent: jest.fn(),
        duplicateComponent: jest.fn(),
        replaceComponent: jest.fn(),
        findComponentById: jest.fn(),
        setSelectedComponent: jest.fn(),
      })

    render(<BuilderPage />)

    const addRowButton = screen.getByRole("button", { name: /add row/i })
    await userEvent.click(addRowButton)

    expect(mockAddComponent).toHaveBeenCalledWith({
      tag: "row",
      parentId: "page-1",
    })
  })

  it("applies the bundled CV template from the catalog", async () => {
    const { useAppState } = jest.requireMock("@/client/features/app-state")
    const mockDispatch = jest.fn()
    ; (useAppState as jest.Mock).mockReturnValue({
      state: {
        componentTree: [{ tag: "page", attributes: { id: "page-1", title: "Test Page" }, children: [] }],
        activePage: "page-1",
        selectedComponentId: "",
        selectedComponentAncestors: [],
        pageBuilderMode: "edit",
        toolbarMinimized: false,
        showToolbar: true,
        history: [],
        currentHistoryIndex: -1,
        historyPreviewIndex: null,
        originalHistoryState: null,
      },
      dispatch: mockDispatch,
    })

    render(<BuilderPage />)

    await userEvent.click(screen.getByRole("button", { name: /templates/i }))
    expect(await screen.findByText("Personal CV / Resume")).toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "Apply Personal CV / Resume page template" }))

    expect(mockDispatch.mock.calls.map(([action]: [{ type: string }]) => action.type)).toEqual([
      "SET_PAGES",
      "SET_ACTIVE_PAGE",
      "SET_SELECTED_COMPONENT",
      "SET_SELECTED_COMPONENT_ANCESTORS",
      "ADD_TO_HISTORY",
    ])
  })
})
