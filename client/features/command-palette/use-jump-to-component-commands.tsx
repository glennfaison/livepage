"use client"

import { useMemo } from "react"
import type { AppNode, AppState, Operations } from "@/client/features/app-state"
import { selectCurrentPage } from "@/client/features/app-state"
import { getComponentInfo } from "@/client/features/design-components"
import type { PaletteCommand } from "./command-palette"

/** Depth-first walk of a page's children, skipping string (text) nodes. */
function flattenPageTree(
  node: AppNode,
  depth = 0,
  acc: Array<{ node: AppNode; depth: number }> = [],
): Array<{ node: AppNode; depth: number }> {
  for (const child of node.children) {
    if (typeof child === "string") continue
    acc.push({ node: child, depth })
    flattenPageTree(child, depth + 1, acc)
  }
  return acc
}

function previewText(node: AppNode): string | undefined {
  const firstStringChild = node.children.find((child): child is string => typeof child === "string")
  return firstStringChild?.slice(0, 40)
}

export function useJumpToComponentCommands({
  state,
  componentOperations,
}: {
  state: AppState
  componentOperations: Operations
}): ReadonlyArray<PaletteCommand> {
  const currentPage = selectCurrentPage(state) ?? state.componentTree[0]

  return useMemo<ReadonlyArray<PaletteCommand>>(() => {
    if (state.pageBuilderMode !== "edit" || !currentPage) return []

    return flattenPageTree(currentPage).map(({ node, depth }) => {
      const info = getComponentInfo(node.tag)
      const preview = previewText(node)
      return {
        id: `jump-${node.attributes.id}`,
        group: "Jump to component",
        label: `${"  ".repeat(depth)}${info.label}`,
        description: preview ? `“${preview}”` : node.attributes.id,
        keywords: [node.tag, node.attributes.id, preview ?? ""],
        icon: info.Icon,
        onSelect: () => componentOperations.setSelectedComponent(node.attributes.id),
      }
    })
  }, [state.pageBuilderMode, currentPage, componentOperations])
}
