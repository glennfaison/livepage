"use client"

import { useCallback } from "react"
import type { AppState } from "@/client/features/app-state"
import { recoverLoadLatest, recoverOverwrite, selectCurrentPage } from "@/client/features/app-state"
import { serializeAppStateAsJson } from "@/client/features/serializers"

export interface UseStaleLockRecoveryProps {
  state: AppState
}

/**
 * Encapsulates the BuilderPage stale-lock recovery concerns: reloading the
 * persisted document ("Load latest here"), exporting this tab's version, and
 * overwriting the stored revision ("Overwrite with this tab").
 *
 * BuilderPage composes this hook and renders the StaleLockBanner; this hook owns
 * the recovery behaviour.
 */
export function useStaleLockRecovery({ state }: UseStaleLockRecoveryProps) {
  const onLoadLatest = useCallback(() => {
    recoverLoadLatest()
  }, [])

  const onExport = useCallback(() => {
    const data = serializeAppStateAsJson(state.componentTree)
    const blob = new Blob([data], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${(selectCurrentPage(state)?.attributes.title ?? "page").toLowerCase().replace(/\s+/g, "-") || "page"}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [state])

  const onOverwrite = useCallback(() => {
    recoverOverwrite()
  }, [])

  return { onLoadLatest, onExport, onOverwrite }
}
