"use client"

import { useMemo } from "react"
import type { AppState, Operations } from "@/client/features/app-state"
import { selectCurrentPage } from "@/client/features/app-state"
import { getComponentInfo, getComponentsAllowedIn } from "@/client/features/design-components"
import type { PaletteCommand } from "./command-palette"

export function useInsertComponentCommands({
  state,
  componentOperations,
}: {
  state: AppState
  componentOperations: Operations
}): ReadonlyArray<PaletteCommand> {
  const currentPage = selectCurrentPage(state) ?? state.componentTree[0]

  return useMemo<ReadonlyArray<PaletteCommand>>(() => {
    const insertParent = state.selectedComponentId
      ? componentOperations.findComponentById(state.componentTree, state.selectedComponentId)
      : currentPage
    const insertParentId = insertParent?.attributes.id

    return (insertParent ? getComponentsAllowedIn(insertParent.tag) : []).map(({ tag, category }) => {
      const info = getComponentInfo(tag)
      return {
        id: `insert-${tag}`,
        group: "Insert component",
        label: `Insert ${info.label}`,
        description: state.selectedComponentId ? "Inside the selected component" : "Onto the current page",
        keywords: [tag, ...info.keywords],
        icon: info.Icon,
        category,
        onSelect: () => componentOperations.addComponent({ tag, parentId: insertParentId }),
      }
    })
  }, [state.selectedComponentId, state.componentTree, currentPage, componentOperations])
}
