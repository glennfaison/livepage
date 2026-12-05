/* eslint-disable @typescript-eslint/no-explicit-any */
import { createDesignComponentInstance } from "@/client/features/design-components"
import { appReducer, initialState } from "@/client/features/app-state"
import type { AppState, AppAction, PersistedSession } from "@/client/features/app-state"
import { generateId } from "@/client/lib/utils"
import { registerComponent } from "@/client/features/design-components/registry-store"

describe("App Reducer", () => {
  let state: AppState

  beforeEach(() => {
    state = { ...initialState }
  })

  it("should return the initial state", () => {
    const result = appReducer(state, {} as AppAction)
    expect(result).toEqual(state)
  })

  it("should handle SET_PAGES", () => {
    const newPages = [
      {
        tag: "page",
        attributes: { id: "page-2", title: "New Page" },
        children: [],
      },
    ] as any

    const action: AppAction = {
      type: "SET_PAGES",
      payload: newPages,
    }

    const result = appReducer(state, action)
    expect(result.componentTree).toEqual(newPages)
  })

  it("should handle ADD_PAGE", () => {
    const newPage = {
      tag: "page",
      attributes: { id: "page-2", title: "New Page" },
      children: [],
    } as any

    const action: AppAction = {
      type: "ADD_PAGE",
      payload: newPage,
    }

    const result = appReducer(state, action)
    expect(result.componentTree).toHaveLength(state.componentTree.length + 1)
    expect(result.componentTree).toContainEqual(newPage)
  })

  it("should handle SET_ACTIVE_PAGE", () => {
    const pageId = "page-2"

    const action: AppAction = {
      type: "SET_ACTIVE_PAGE",
      payload: pageId,
    }

    const result = appReducer(state, action)
    expect(result.activePage).toBe(pageId)
  })

  it("should handle INSERT_COMPONENT to root level", () => {
    const action: AppAction = {
      type: "INSERT_COMPONENT",
      payload: {
        newComponentTag: "header1",
        parentId: "page-1",
        index: 0,
      },
    }

    const result = appReducer(state, action)
    expect(result.componentTree[0].children).toHaveLength(1)
    expect((result.componentTree[0].children[0] as any).tag).toBe("header1")
    expect(result.selectedComponentId).toBe((result.componentTree[0].children[0] as any).attributes.id)
  })

  it("should record history after INSERT_COMPONENT", () => {
    const action: AppAction = {
      type: "INSERT_COMPONENT",
      payload: {
        newComponentTag: "header1",
        parentId: "page-1",
        index: 0,
      },
    }

    const result = appReducer(state, action)
    expect(result.history).toHaveLength(1)
    expect(result.currentHistoryIndex).toBe(0)
    expect((result.history[0].pageState[0].children[0] as { tag: string }).tag).toBe("header1")
  })

  it("should generate unique history ids across rapid updates", () => {
    const dateNowSpy = jest.spyOn(Date, "now").mockReturnValue(1782154286619)
    const randomSpy = jest.spyOn(Math, "random")
      .mockReturnValueOnce(0.1111111111111111)
      .mockReturnValueOnce(0.2222222222222222)
      .mockReturnValueOnce(0.3333333333333333)
      .mockReturnValueOnce(0.4444444444444444)

    try {
      const firstInsert = appReducer(state, {
        type: "INSERT_COMPONENT",
        payload: {
          newComponentTag: "header1",
          parentId: "page-1",
          index: 0,
        },
      })

      const secondResult = appReducer(firstInsert, {
        type: "ADD_TO_HISTORY",
        payload: {
          action: "Manual history entry",
          pageState: firstInsert.componentTree,
        },
      })

      expect(secondResult.history[0].id).not.toBe(secondResult.history[1].id)
    } finally {
      randomSpy.mockRestore()
      dateNowSpy.mockRestore()
    }
  })

  it("should handle SET_SELECTED_COMPONENT", () => {
    const componentId = "test-component-id"

    const action: AppAction = {
      type: "SET_SELECTED_COMPONENT",
      payload: componentId,
    }

    const result = appReducer(state, action)
    expect(result.selectedComponentId).toBe(componentId)
  })

  it("should handle SET_PAGE_BUILDER_MODE", () => {
    const action: AppAction = {
      type: "SET_PAGE_BUILDER_MODE",
      payload: "preview",
    }

    const result = appReducer(state, action)
    expect(result.pageBuilderMode).toBe("preview")
  })

  describe("history truncation after an undo", () => {
    function insertHeader(currentState: AppState, index: number): AppState {
      return appReducer(currentState, {
        type: "INSERT_COMPONENT",
        payload: { newComponentTag: "header1", parentId: "page-1", index },
      })
    }

    it("drops abandoned future entries when a new edit follows an undo (INSERT_COMPONENT)", () => {
      const afterFirstEdit = insertHeader(state, 0)
      const afterSecondEdit = insertHeader(afterFirstEdit, 0)
      expect(afterSecondEdit.history).toHaveLength(2)
      expect(afterSecondEdit.currentHistoryIndex).toBe(1)

      // Simulate "Undo" (as the command palette does): jump back to index 0
      // without going through the reducer's own history-append path.
      const afterUndo: AppState = {
        ...afterSecondEdit,
        componentTree: afterSecondEdit.history[0].pageState,
        currentHistoryIndex: 0,
      }

      // A brand new edit made after the undo should overwrite the abandoned
      // "future" entry (the old index-1 entry) rather than pile up after it.
      const afterThirdEdit = insertHeader(afterUndo, 0)

      expect(afterThirdEdit.history).toHaveLength(2)
      expect(afterThirdEdit.currentHistoryIndex).toBe(1)
      expect(afterThirdEdit.history[1].action).toBe("Inserted header1")
      // The abandoned entry from afterSecondEdit must not still be present.
      expect(afterThirdEdit.history[1].id).not.toBe(afterSecondEdit.history[1].id)
    })

    it("drops abandoned future entries when a new edit follows an undo (ADD_TO_HISTORY)", () => {
      const afterFirstEdit = insertHeader(state, 0)
      const afterSecondEdit = insertHeader(afterFirstEdit, 0)

      const afterUndo: AppState = {
        ...afterSecondEdit,
        componentTree: afterSecondEdit.history[0].pageState,
        currentHistoryIndex: 0,
      }

      const afterManualEntry = appReducer(afterUndo, {
        type: "ADD_TO_HISTORY",
        payload: { action: "Applied page template: Test", pageState: afterUndo.componentTree },
      })

      expect(afterManualEntry.history).toHaveLength(2)
      expect(afterManualEntry.currentHistoryIndex).toBe(1)
      expect(afterManualEntry.history[1].action).toBe("Applied page template: Test")
    })

    it("still appends normally when there is no earlier undo", () => {
      const afterFirstEdit = insertHeader(state, 0)
      const afterSecondEdit = insertHeader(afterFirstEdit, 0)

      expect(afterSecondEdit.history).toHaveLength(2)
      expect(afterSecondEdit.currentHistoryIndex).toBe(1)
      expect(afterSecondEdit.history[0].id).toBe(afterFirstEdit.history[0].id)
    })
  })

  describe("HYDRATE_FROM_STORAGE", () => {
    const restoredSession: PersistedSession = {
      componentTree: [{ tag: "page", attributes: { id: "page-9", title: "Restored" }, children: [] }],
      promptAssistEnabled: true,
    }

    it("adopts the stored component tree and prompt assist flag", () => {
      const result = appReducer(state, { type: "HYDRATE_FROM_STORAGE", payload: restoredSession })

      expect(result.componentTree).toEqual(restoredSession.componentTree)
      expect(result.promptAssistEnabled).toBe(true)
      expect(result.stale).toBe(false)
    })

    it("seeds the initial history entry from the adopted tree", () => {
      const result = appReducer(state, { type: "HYDRATE_FROM_STORAGE", payload: restoredSession })

      expect(result.history).toHaveLength(1)
      expect(result.history[0].action).toBe("Page created")
      expect(result.history[0].pageState).toEqual(restoredSession.componentTree)
      expect(result.currentHistoryIndex).toBe(0)
    })

    it("keeps the current value for fields that were never stored", () => {
      const result = appReducer(state, {
        type: "HYDRATE_FROM_STORAGE",
        payload: { componentTree: null, promptAssistEnabled: null },
      })

      expect(result.componentTree).toEqual(state.componentTree)
      expect(result.promptAssistEnabled).toBe(state.promptAssistEnabled)
      expect(result.stale).toBe(state.stale)
      expect(result.history).toHaveLength(1)
      expect(result.history[0].action).toBe("Page created")
    })

    it("does not re-seed history when a session already has entries", () => {
      const withHistory = appReducer(state, {
        type: "INSERT_COMPONENT",
        payload: { newComponentTag: "header1", parentId: "page-1", index: 0 },
      })

      const result = appReducer(withHistory, { type: "HYDRATE_FROM_STORAGE", payload: restoredSession })

      expect(result.history).toEqual(withHistory.history)
      expect(result.currentHistoryIndex).toBe(withHistory.currentHistoryIndex)
      expect(result.componentTree).toEqual(restoredSession.componentTree)
    })
  })
})

describe("insertComponent", () => {
  it("should insert a component at the root level if no parentId is provided", () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { insertComponent } = require("@/client/features/app-state/commands/helpers")
    const state = { ...initialState, componentTree: [] }
    const component = createDesignComponentInstance("header1", generateId())
    const newComponents = insertComponent({ components: state.componentTree, newComponent: component })
    state.componentTree = newComponents
    expect(state.componentTree).toHaveLength(1)
    expect(state.componentTree[0]).toEqual(component)
  })

  it("should insert a component as a child of a parent component", () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { insertComponent } = require("@/client/features/app-state/commands/helpers")
    const parent = createDesignComponentInstance("row", generateId())
    const state = { ...initialState, componentTree: [parent] }
    const child = createDesignComponentInstance("header1", generateId())
    const newComponents = insertComponent({ components: state.componentTree, newComponent: child, parentId: parent.attributes.id })
    state.componentTree = newComponents
    expect(state.componentTree[0].children).toHaveLength(1)
    expect(state.componentTree[0].children[0]).toEqual(child)
  })
})

describe("App Reducer stale gating", () => {
  it("rejects document-changing actions while stale", () => {
    const staleState: AppState = { ...initialState, stale: true }

    const edited = appReducer(staleState, {
      type: "INSERT_COMPONENT",
      payload: { newComponentTag: "header1", parentId: "page-1", index: 0 },
    })

    expect(edited).toBe(staleState)
    expect(edited.componentTree).toEqual(staleState.componentTree)
    expect(edited.stale).toBe(true)
  })

  it("allows UI-only actions while stale", () => {
    const staleState: AppState = { ...initialState, stale: true }

    const edited = appReducer(staleState, { type: "SET_TOOLBAR_MINIMIZED", payload: true })

    expect(edited.toolbarMinimized).toBe(true)
    expect(edited.stale).toBe(true)
  })

  it("allows clearing stale so recovery can proceed", () => {
    const staleState: AppState = { ...initialState, stale: true }

    const cleared = appReducer(staleState, { type: "SET_STALE", payload: false })

    expect(cleared.stale).toBe(false)
  })
})

describe("DISCARD_CHANGES restores full baseline", () => {
  it("resets activePage, clears selection, truncates history after template-style apply", () => {
    // Baseline empty page
    const baseline = appReducer(initialState, {
      type: "ADD_TO_HISTORY",
      payload: { action: "Page created", pageState: initialState.componentTree },
    })
    expect(baseline.history).toHaveLength(1)
    expect(baseline.activePage).toBe("page-1")

    // Simulate template apply: replace pages, set active page to template id, add history
    const templatePage = {
      tag: "page",
      attributes: {
        id: "farm-logistics-template-page",
        title: "Fieldrun",
        "custom-classes": "overflow-hidden rounded-none border-0 bg-[#f4f1e8]",
      },
      children: [],
    }
    let afterApply = appReducer(baseline, { type: "SET_PAGES", payload: [templatePage] })
    afterApply = appReducer(afterApply, { type: "SET_ACTIVE_PAGE", payload: "farm-logistics-template-page" })
    afterApply = appReducer(afterApply, { type: "SET_SELECTED_COMPONENT", payload: "some-child" })
    afterApply = appReducer(afterApply, {
      type: "ADD_TO_HISTORY",
      payload: { action: "Applied page template", pageState: afterApply.componentTree },
    })

    expect(afterApply.activePage).toBe("farm-logistics-template-page")
    expect(afterApply.history.length).toBeGreaterThan(1)
    expect(afterApply.selectedComponentId).toBe("some-child")

    const discarded = appReducer(afterApply, { type: "DISCARD_CHANGES" })

    expect(discarded.componentTree[0].attributes.id).toBe("page-1")
    expect(discarded.componentTree[0].attributes["custom-classes"]).toBeUndefined()
    expect(discarded.activePage).toBe("page-1")
    expect(discarded.selectedComponentId).toBe("")
    expect(discarded.selectedComponentAncestors).toEqual([])
    expect(discarded.history).toHaveLength(1)
    expect(discarded.currentHistoryIndex).toBe(0)
    expect(discarded.historyPreviewIndex).toBeNull()
    expect(discarded.originalHistoryState).toBeNull()
  })
})

describe("MOVE_COMPONENT history", () => {
  const node = (id: string, children: any[] = []): any =>
    ({ tag: "row", attributes: { id }, children })

  it("records history when the component moves", () => {
    const tree = [node("page", [node("A"), node("B"), node("C")])]
    const state: AppState = { ...initialState, componentTree: tree, history: [], currentHistoryIndex: -1 }

    const result = appReducer(state, {
      type: "MOVE_COMPONENT",
      payload: { componentId: "A", newParentId: "page", index: 2 },
    })

    expect(result.componentTree[0].children.map((c: any) => c.attributes.id)).toEqual(["B", "A", "C"])
    expect(result.history).toHaveLength(1)
    expect(result.history[0].action).toBe("Moved A")
  })

  it("records no history for a no-op drop onto the component's own position", () => {
    const tree = [node("page", [node("A"), node("B"), node("C")])]
    const state: AppState = { ...initialState, componentTree: tree, history: [], currentHistoryIndex: -1 }

    // Dropping B onto the divider before itself (index 1) or after itself (index 2) is a no-op.
    const before = appReducer(state, {
      type: "MOVE_COMPONENT",
      payload: { componentId: "B", newParentId: "page", index: 1 },
    })
    const after = appReducer(state, {
      type: "MOVE_COMPONENT",
      payload: { componentId: "B", newParentId: "page", index: 2 },
    })

    expect(before.history).toHaveLength(0)
    expect(after.history).toHaveLength(0)
    expect(before.componentTree).toEqual(tree)
    expect(after.componentTree).toEqual(tree)
  })
})

describe("REPLACE_COMPONENT with component templates", () => {
  it("records the template history description and selects the new root", () => {
    const targetId = "target-comp"
    const page = {
      tag: "page",
      attributes: { id: "page-1" },
      children: [
        {
          tag: "column",
          attributes: { id: targetId },
          children: [],
        },
      ],
    } as any
    let state = appReducer(initialState, { type: "SET_PAGES", payload: [page] })
    state = appReducer(state, { type: "SET_ACTIVE_PAGE", payload: "page-1" })

    const newRoot = {
      tag: "column",
      attributes: { id: "cta-root-copy" },
      children: [],
    }
    const action: AppAction = {
      type: "REPLACE_COMPONENT",
      payload: {
        oldComponentId: targetId,
        newComponent: newRoot,
        historyDescription: "Replaced target-comp with component template: Call to Action",
      },
    }
    const result = appReducer(state, action)

    expect(result.selectedComponentId).toBe("cta-root-copy")
    expect(result.history[result.history.length - 1].action).toBe(
      "Replaced target-comp with component template: Call to Action",
    )
    const pageAfter = result.componentTree[0] as any
    expect(pageAfter.children[0].attributes.id).toBe("cta-root-copy")
  })

  it("leaves state unchanged when the target is missing", () => {
    const action: AppAction = {
      type: "REPLACE_COMPONENT",
      payload: {
        oldComponentId: "missing",
        newComponent: { tag: "div", attributes: { id: "new" }, children: [] },
      },
    }
    const result = appReducer(initialState, action)
    expect(result).toEqual(initialState)
  })

  it("undo restores the original tree after a template replace", () => {
    const targetId = "target-comp"
    const page = {
      tag: "page",
      attributes: { id: "page-1" },
      children: [
        {
          tag: "column",
          attributes: { id: targetId, "data-source": "old" },
          children: [{ tag: "text", attributes: { id: "child" }, children: [] }],
        },
      ],
    } as any
    let state = appReducer(initialState, { type: "SET_PAGES", payload: [page] })
    state = appReducer(state, { type: "SET_ACTIVE_PAGE", payload: "page-1" })
    state = appReducer(state, {
      type: "ADD_TO_HISTORY",
      payload: { action: "Baseline", pageState: state.componentTree },
    })
    const before = state.componentTree
    const beforeIndex = state.currentHistoryIndex

    const newRoot = {
      tag: "column",
      attributes: { id: "new-root" },
      children: [],
    }
    state = appReducer(state, {
      type: "REPLACE_COMPONENT",
      payload: {
        oldComponentId: targetId,
        newComponent: newRoot,
        historyDescription: "Replaced with template",
      },
    })
    expect((state.componentTree[0] as any).children[0].attributes.id).toBe("new-root")

    const undone = appReducer(state, {
      type: "RESTORE_FROM_HISTORY",
      payload: { historyIndex: beforeIndex },
    })
    expect(undone.componentTree).toEqual(before)
  })
})

  it("rejects pasting a child into a parent that does not accept children (fail closed)", () => {
    // Register a parent that does not accept children so the guard fails closed.
    registerComponent({
      tag: "no-children",
      acceptsChildren: false,
      label: "No Children",
      category: "Layout",
      description: "",
      keywords: [],
      Icon: null,
      defaultChildren: [],
      attributes: [],
      PreviewModeComponent: () => null,
      EditModeComponent: () => null,
    })

    const pageId = "page-1"
    const parentId = "rejecting-parent"
    const stateWithParent: AppState = {
      ...initialState,
      componentTree: [
        {
          tag: "page",
          attributes: { id: pageId, title: "Page" },
          children: [
            {
              tag: "no-children",
              attributes: { id: parentId },
              children: [],
            },
          ],
        },
      ],
      selectedComponentId: parentId,
    }

    const copied = {
      tag: "paragraph",
      attributes: { id: "copied-para" },
      children: ["hello"],
    }

    const result = appReducer(stateWithParent, {
      type: "PASTE_COMPONENT",
      payload: { copied, selectedId: parentId },
    })

    // The parent should not have gained the pasted node as a direct child
    const parentAfter = (result.componentTree[0] as any).children.find((c: any) => c.attributes.id === parentId)
    expect(parentAfter.children).toHaveLength(0)

    // Paste still occurs as a sibling under the page
    const pageChildren = (result.componentTree[0] as any).children
    expect(pageChildren.some((c: any) => String(c.attributes.id).includes("-paste-"))).toBe(true)
  })

  it("rejects pasting when child metadata is unavailable (fail closed)", () => {
    registerComponent({
      tag: "accepts-children",
      acceptsChildren: true,
      label: "Accepts Children",
      category: "Layout",
      description: "",
      keywords: [],
      Icon: null,
      defaultChildren: [],
      attributes: [],
      PreviewModeComponent: () => null,
      EditModeComponent: () => null,
    })

    const stateWithParent: AppState = {
      ...initialState,
      componentTree: [
        {
          tag: "page",
          attributes: { id: "page-1", title: "Page" },
          children: [
            {
              tag: "accepts-children",
              attributes: { id: "accepting-parent" },
              children: [],
            },
          ],
        },
      ],
      selectedComponentId: "accepting-parent",
    }

    const result = appReducer(stateWithParent, {
      type: "PASTE_COMPONENT",
      payload: {
        copied: {
          tag: "unregistered-child",
          attributes: { id: "copied-unknown" },
          children: [],
        },
        selectedId: "accepting-parent",
      },
    })

    const parent = (result.componentTree[0] as any).children.find(
      (child: any) => child.attributes.id === "accepting-parent",
    )
    expect(parent.children).toHaveLength(0)
  })
