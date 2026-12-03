import type { AppAction, AppNode, AppState, HistoryEntry } from "@/client/features/types"
import { generateId } from "@/client/lib/utils"
import { logger } from "@/client/lib/logger"
import { deepClone } from "@/client/lib/deep-clone"
import { componentMetadataByTag } from "@/client/features/design-components/registry-store"
import {
  insertComponent,
  updateComponent,
  removeComponent,
  duplicateComponent,
  pasteComponent,
  duplicatePage,
  replaceComponent,
  moveComponent,
  findComponentParentTree,
  findComponentById,
} from "./helpers"

/**
 * The reducer's starting state. It must stay browser-free: the server and the
 * client's first render both use it, so any `window` or `localStorage` read
 * here makes those renders diverge and hydration fails. Browser-persisted
 * state is adopted after mount via `HYDRATE_FROM_STORAGE`.
 */
export function createInitialState(): AppState {
  return {
    componentTree: [
      {
        tag: "page",
        attributes: {
          id: "page-1",
          title: "Home Page",
        },
        children: [],
      },
    ],
    activePage: "page-1",
    selectedComponentId: "",
    selectedComponentAncestors: [],
    pageBuilderMode: "edit",
    toolbarMinimized: false,
    showToolbar: true,
    promptAssistEnabled: false,
    history: [],
    currentHistoryIndex: -1,
    historyPreviewIndex: null,
    originalHistoryState: null,
    stale: false,
  }
}

export const initialState = createInitialState()

/**
 * Appends a new history entry, discarding any "future" entries left over
 * from an earlier undo first.
 *
 * Both call sites used to append onto `state.history` unconditionally and
 * set `currentHistoryIndex` from the *old* array length / index. After an
 * undo (currentHistoryIndex pointing before the end of `history`), that left
 * the abandoned "future" entries in the array and pointed `currentHistoryIndex`
 * at the wrong slot, so a later redo could land on a stale, orphaned branch
 * instead of the edit that was just made. Slicing history down to the current
 * position before appending is the standard undo/redo-stack fix.
 */
function appendHistoryEntry(
  state: AppState,
  pageState: AppState["componentTree"],
  historyAction: string,
): Pick<AppState, "history" | "currentHistoryIndex"> {
  const newEntry: HistoryEntry = {
    id: generateId(),
    action: historyAction,
    timestamp: new Date(),
    pageState: deepClone(pageState),
  }

  const historyUpToCurrent = state.history.slice(0, state.currentHistoryIndex + 1)

  return {
    history: [...historyUpToCurrent, newEntry],
    currentHistoryIndex: historyUpToCurrent.length,
  }
}

function withHistory(
  state: AppState,
  componentTree: AppState["componentTree"],
  historyAction: string,
): AppState {
  return {
    ...state,
    componentTree,
    ...appendHistoryEntry(state, componentTree, historyAction),
  }
}

/** Actions that mutate `componentTree`. Rejected by the reducer while the tab is stale. */
function isDocumentChange(action: AppAction): boolean {
  switch (action.type) {
    case "INSERT_COMPONENT":
    case "UPDATE_COMPONENT":
    case "REMOVE_COMPONENT":
    case "DUPLICATE_COMPONENT":
    case "PASTE_COMPONENT":
    case "REPLACE_COMPONENT":
    case "MOVE_COMPONENT":
    case "SET_PAGES":
    case "ADD_PAGE":
    case "UPDATE_PAGE":
    case "DUPLICATE_PAGE":
    case "RESTORE_FROM_HISTORY":
    case "DISCARD_CHANGES":
      return true
    default:
      return false
  }
}

export function appReducer(state: AppState, action: AppAction): AppState {
  /**
   * While a tab is stale (another tab has a newer stored revision), reject
   * every document-changing action so the stale tab can never overwrite
   * another tab's edits. Gating at the reducer covers keyboard shortcuts and
   * the command palette, not only the UI. `SET_STALE` and `HYDRATE_FROM_STORAGE`
   * are not document changes and pass through so recovery and hydration work.
   */
  if (state.stale && isDocumentChange(action)) {
    return state
  }

  switch (action.type) {
    case "INSERT_COMPONENT": {
      const { newComponent: providedComponent, newComponentTag, parentId, index } = action.payload
      const tag = (providedComponent?.tag ?? newComponentTag ?? "div") as string
      const componentId = providedComponent?.attributes?.id ?? generateId()
      const newComponent: AppNode = providedComponent ?? {
        tag,
        attributes: { id: componentId },
        children: [],
      }
      return withHistory(
        {
          ...state,
          componentTree: insertComponent({ components: state.componentTree, newComponent, parentId, index }),
          selectedComponentId: newComponent.attributes.id,
        },
        insertComponent({ components: state.componentTree, newComponent, parentId, index }),
        `Inserted ${tag}`,
      )
    }

    case "UPDATE_COMPONENT": {
      const { componentId, updates } = action.payload
      const updated = { value: false }
      const newComponentTree = updateComponent({
        components: state.componentTree,
        componentId,
        updates,
        updated,
      })
      if (!updated.value) {
        logger.error(`Invalid component ID: ${componentId}`)
        return { ...state }
      }
      return withHistory(
        {
        ...state,
        componentTree: newComponentTree,
        },
        newComponentTree,
        `Updated ${componentId}`,
      )
    }

    case "REMOVE_COMPONENT": {
      const { componentId } = action.payload
      if (!findComponentById(state.componentTree, componentId)) {
        return state
      }
      const newComponentTree = removeComponent({ components: state.componentTree, componentId })
      return withHistory(
        {
        ...state,
        componentTree: newComponentTree,
        selectedComponentId: state.selectedComponentId === componentId ? "" : state.selectedComponentId,
        },
        newComponentTree,
        `Removed ${componentId}`,
      )
    }

    case "DUPLICATE_COMPONENT": {
      const { componentId } = action.payload
      if (!findComponentById(state.componentTree, componentId)) {
        return state
      }
      const newTree = duplicateComponent({ components: state.componentTree, componentId })
      return withHistory(
        {
        ...state,
        componentTree: newTree,
        },
        newTree,
        `Duplicated ${componentId}`,
      )
    }

    case "PASTE_COMPONENT": {
      const { copied, selectedId } = action.payload
      const canAcceptChild = (parentTag: string, childTag: string) => {
        try {
          const parentMeta = componentMetadataByTag[parentTag]
          if (!parentMeta?.acceptsChildren) return false
          if (parentMeta.allowedChildTags && !parentMeta.allowedChildTags.includes(childTag)) return false
          const childMeta = componentMetadataByTag[childTag]
          if (!childMeta) return false
          if (childMeta.allowedParentTags && !childMeta.allowedParentTags.includes(parentTag)) return false
          return true
        } catch {
          // Fail closed: if metadata is unavailable, do not allow the paste.
          return false
        }
      }
      const { tree: newTree } = pasteComponent({
        components: state.componentTree,
        copied,
        selectedId,
        canAcceptChild,
      })
      // Select the newly pasted root (its id ends with the paste suffix)
      const pastedId = (function findPasted(nodes: typeof newTree): string | null {
        for (const n of nodes) {
          if (typeof n === "string") continue
          if (String(n.attributes.id).includes("-paste-")) return n.attributes.id
          const inner = findPasted(n.children as typeof newTree)
          if (inner) return inner
        }
        return null
      })(newTree)
      return withHistory(
        {
          ...state,
          componentTree: newTree,
          selectedComponentId: pastedId ?? selectedId,
        },
        newTree,
        "Pasted component",
      )
    }

    case "REPLACE_COMPONENT": {
      const { oldComponentId, newComponent: providedComponent, newComponentTag, historyDescription } = action.payload
      if (!findComponentById(state.componentTree, oldComponentId)) {
        return state
      }
      const tag = (providedComponent?.tag ?? newComponentTag ?? "div") as string
      const componentId = providedComponent?.attributes?.id ?? generateId()
      const newComponent: AppNode = providedComponent ?? {
        tag,
        attributes: { id: componentId },
        children: [],
      }
      const newComponentTree = replaceComponent({ components: state.componentTree, oldComponentId, newComponent })
      const historyText = historyDescription ?? `Replaced ${oldComponentId} with ${tag}`
      return withHistory(
        {
          ...state,
          componentTree: newComponentTree,
          selectedComponentId: newComponent.attributes.id,
        },
        newComponentTree,
        historyText,
      )
    }

    case "MOVE_COMPONENT": {
      const { componentId, newParentId, index } = action.payload
      if (!findComponentById(state.componentTree, componentId)) {
        return state
      }
      if (!findComponentById(state.componentTree, newParentId)) {
        return state
      }
      // Prevent moving a component into its own descendant
      const parentTree = findComponentParentTree({ components: state.componentTree, componentId: newParentId })
      if (parentTree.some((p) => p.attributes.id === componentId)) {
        return state
      }
      const newComponentTree = moveComponent({
        components: state.componentTree,
        componentId,
        newParentId,
        index,
      })
      // A drop onto the component's own current position (or any no-op) must not record history.
      if (JSON.stringify(newComponentTree) === JSON.stringify(state.componentTree)) {
        return state
      }
      return withHistory(
        {
          ...state,
          componentTree: newComponentTree,
          selectedComponentId: componentId,
        },
        newComponentTree,
        `Moved ${componentId}`,
      )
    }

    case "SET_PAGES":
      return {
        ...state,
        componentTree: action.payload,
      }

    case "ADD_PAGE":
      return withHistory(
        {
        ...state,
        componentTree: [...state.componentTree, action.payload],
        },
        [...state.componentTree, action.payload],
        `Added page ${action.payload.attributes.id}`,
      )

    case "UPDATE_PAGE":
      return withHistory(
        {
          ...state,
          componentTree: state.componentTree.map((page) =>
            page.attributes.id === action.payload.id ? { ...page, ...action.payload.updates } : page,
          ),
        },
        state.componentTree.map((page) =>
          page.attributes.id === action.payload.id ? { ...page, ...action.payload.updates } : page,
        ),
        `Updated page ${action.payload.id}`,
      )

    case "SET_ACTIVE_PAGE":
      return {
        ...state,
        activePage: action.payload,
      }

    case "SET_SELECTED_COMPONENT":
      return {
        ...state,
        selectedComponentId: action.payload,
      }

    case "SET_SELECTED_COMPONENT_ANCESTORS": {
      const ancestors = findComponentParentTree({ components: state.componentTree, componentId: action.payload })
      return {
        ...state,
        selectedComponentAncestors: ancestors.slice(1),
      }
    }

    case "SET_PAGE_BUILDER_MODE":
      return {
        ...state,
        pageBuilderMode: action.payload,
      }

    case "SET_TOOLBAR_MINIMIZED":
      return {
        ...state,
        toolbarMinimized: action.payload,
      }

    case "SET_SHOW_TOOLBAR":
      return {
        ...state,
        showToolbar: action.payload,
      }

    case "SET_PROMPT_ASSIST_ENABLED":
      return {
        ...state,
        promptAssistEnabled: action.payload,
      }

    case "SET_STALE":
      return {
        ...state,
        stale: action.payload,
      }

    case "HYDRATE_FROM_STORAGE": {
      // Adopts the browser-persisted session after mount. Hydration never
      // writes to storage; UI fields are restored from the separate UI key.
      const persisted = action.payload
      const adopted: AppState = {
        ...state,
        componentTree: persisted.componentTree ?? state.componentTree,
        promptAssistEnabled: persisted.promptAssistEnabled ?? state.promptAssistEnabled,
        stale: false,
      }
      if (adopted.history.length > 0 || adopted.componentTree.length === 0) return adopted
      return {
        ...adopted,
        ...appendHistoryEntry(adopted, adopted.componentTree, "Page created"),
      }
    }

    case "DUPLICATE_PAGE": {
      const activePage = state.componentTree.find(
        (p) => p.tag === "page" && p.attributes.id === state.activePage
      )
      if (!activePage) return state

      const newComponentTree = duplicatePage({
        components: state.componentTree,
        pageId: state.activePage,
      })

      const newPage = newComponentTree.find(
        (p) => p.tag === "page" && p.attributes.id !== activePage.attributes.id && p.attributes.title === `${activePage.attributes.title ?? "Page"} (copy)`
      )

      return withHistory(
        {
          ...state,
          componentTree: newComponentTree,
          activePage: newPage?.attributes.id ?? state.activePage,
        },
        newComponentTree,
        `Duplicated page ${activePage.attributes.id}`,
      )
    }

    case "ADD_TO_HISTORY": {
      const { action: historyAction, pageState } = action.payload
      return {
        ...state,
        ...appendHistoryEntry(state, pageState, historyAction),
      }
    }

    case "SET_CURRENT_HISTORY_INDEX":
      return {
        ...state,
        currentHistoryIndex: action.payload,
      }

    case "SET_HISTORY_PREVIEW_INDEX":
      return {
        ...state,
        historyPreviewIndex: action.payload,
      }

    case "SET_ORIGINAL_HISTORY_STATE":
      return {
        ...state,
        originalHistoryState: action.payload,
      }

    case "RESTORE_FROM_HISTORY": {
      const { historyIndex } = action.payload
      const selectedEntry = state.history[historyIndex]
      if (!selectedEntry) return state

      return {
        ...state,
        componentTree: deepClone(selectedEntry.pageState),
        historyPreviewIndex: historyIndex,
        originalHistoryState: state.originalHistoryState || deepClone(state.componentTree),
      }
    }

    case "DISCARD_CHANGES": {
      if (state.history.length > 1) {
        const firstEntry = state.history[0]
        const baselineTree = deepClone(firstEntry.pageState)
        // Baseline active page is the id of the first page node in the restored tree
        // (initial state uses "page-1"; template apply replaces the tree and sets a different id).
        const baselinePageId =
          baselineTree.find((node) => node.tag === "page")?.attributes.id ?? state.activePage
        return {
          ...state,
          componentTree: baselineTree,
          activePage: baselinePageId,
          selectedComponentId: "",
          selectedComponentAncestors: [],
          history: [firstEntry],
          currentHistoryIndex: 0,
          historyPreviewIndex: null,
          originalHistoryState: null,
        }
      }
      return state
    }

    default:
      return state
  }
}
