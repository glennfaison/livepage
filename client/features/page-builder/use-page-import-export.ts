"use client"

import { useCallback, useRef, useState } from "react"
import type React from "react"
import type { AppState, AppAction, AppNode } from "@/client/features/app-state"
import { usePageOperations } from "@/client/features/page-builder/hooks"
import {
  serializeAppStateAsHtml,
  validateHtmlExport,
  type ValidationResult,
} from "@/client/features/serializers"
import { toast } from "@/client/components/ui/use-toast"

export interface UsePageImportExportProps {
  state: AppState
  dispatch: React.Dispatch<AppAction>
  componentOperations: {
    findComponentById: (
      components: ReadonlyArray<AppNode | string>,
      id: string,
    ) => AppNode | null
  }
}

/**
 * Encapsulates the BuilderPage import/export concerns: saving the page as
 * JSON/shortcode/HTML, importing a page from a file, the export/import dropdown
 * state, the HTML validation dialog, and the pending-flags used to disable the
 * export trigger and file inputs while a mutation is in flight.
 *
 * BuilderPage composes this hook and owns the layout; this hook owns the
 * import/export behaviour and its derived state.
 */
export function usePageImportExport({
  state,
  dispatch,
  componentOperations,
}: UsePageImportExportProps) {
  const {
    savePageAsJsonMutation,
    savePageAsShortcodeMutation,
    savePageAsHtmlMutation,
    loadPageFromJsonMutation,
    loadPageFromShortcodeMutation,
  } = usePageOperations(state)

  const jsonFileInputRef = useRef<HTMLInputElement>(null)
  const shortcodeFileInputRef = useRef<HTMLInputElement>(null)
  const [saveDropdownOpen, setSaveDropdownOpen] = useState(false)
  const [loadDropdownOpen, setLoadDropdownOpen] = useState(false)
  const [validationDialogOpen, setValidationDialogOpen] = useState(false)
  const [pendingExportAction, setPendingExportAction] = useState<"preview" | "copy" | null>(null)
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null)

  const anyExportPending =
    savePageAsJsonMutation.isPending ||
    savePageAsShortcodeMutation.isPending ||
    savePageAsHtmlMutation.isPending
  const anyImportPending =
    loadPageFromJsonMutation.isPending || loadPageFromShortcodeMutation.isPending

  const saveAsJSON = useCallback(() => {
    savePageAsJsonMutation.mutate(state.componentTree)
    setSaveDropdownOpen(false)
  }, [savePageAsJsonMutation, state.componentTree])

  const saveAsShortcode = useCallback(() => {
    savePageAsShortcodeMutation.mutate(state.componentTree)
    setSaveDropdownOpen(false)
  }, [savePageAsShortcodeMutation, state.componentTree])

  const saveAsHTML = useCallback(() => {
    savePageAsHtmlMutation.mutate(state.componentTree)
    setSaveDropdownOpen(false)
  }, [savePageAsHtmlMutation, state.componentTree])

  const saveAsSelfContainedHTML = useCallback(() => {
    savePageAsHtmlMutation.mutate({ componentTree: state.componentTree, selfContained: true })
    setSaveDropdownOpen(false)
  }, [savePageAsHtmlMutation, state.componentTree])

  const handleValidationProceedForAction = useCallback(
    (action: "preview" | "copy") => {
      const html = serializeAppStateAsHtml(state.componentTree, {
        assetBaseUrl: window.location.origin,
      })
      if (action === "preview") {
        const blob = new Blob([html], { type: "text/html" })
        const url = URL.createObjectURL(blob)
        const previewWindow = window.open(url, "_blank")
        if (!previewWindow) {
          toast({
            title: "Preview blocked",
            description:
              "Please allow popups for this site to preview the export.",
            variant: "destructive",
          })
          URL.revokeObjectURL(url)
        }
      } else if (action === "copy") {
        navigator.clipboard.writeText(html).then(
          () => {
            toast({
              title: "HTML copied",
              description: "Exported HTML has been copied to clipboard.",
            })
          },
          () => {
            toast({
              title: "Copy failed",
              description: "Failed to copy HTML to clipboard.",
              variant: "destructive",
            })
          },
        )
      }
    },
    [state.componentTree],
  )

  const previewExport = useCallback(() => {
    const validation = validateHtmlExport(state.componentTree, window.location.origin)
    if (!validation.hasErrors && !validation.hasWarnings) {
      handleValidationProceedForAction("preview")
      return
    }
    setValidationResult(validation)
    setPendingExportAction("preview")
    setValidationDialogOpen(true)
    setSaveDropdownOpen(false)
  }, [state.componentTree, handleValidationProceedForAction])

  const copyHtmlToClipboard = useCallback(() => {
    const validation = validateHtmlExport(state.componentTree, window.location.origin)
    if (!validation.hasErrors && !validation.hasWarnings) {
      handleValidationProceedForAction("copy")
      return
    }
    setValidationResult(validation)
    setPendingExportAction("copy")
    setValidationDialogOpen(true)
    setSaveDropdownOpen(false)
  }, [state.componentTree, handleValidationProceedForAction])

  const handleValidationProceed = useCallback(() => {
    if (pendingExportAction) {
      handleValidationProceedForAction(pendingExportAction)
    }
    setValidationDialogOpen(false)
    setPendingExportAction(null)
    setValidationResult(null)
  }, [pendingExportAction, handleValidationProceedForAction])

  const handleValidationCancel = useCallback(() => {
    setValidationDialogOpen(false)
    setPendingExportAction(null)
    setValidationResult(null)
  }, [])

  const loadPage = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>, uploadType: "json" | "shortcode") => {
      const file = event.target.files?.[0]
      if (!file) return

      const loadPageMutation =
        uploadType === "json" ? loadPageFromJsonMutation : loadPageFromShortcodeMutation
      loadPageMutation.mutate(file, {
        onSuccess: (loadedComponentTree) => {
          const currentPage = componentOperations.findComponentById(
            loadedComponentTree,
            state.activePage,
          )
          dispatch({ type: "SET_PAGES", payload: loadedComponentTree })
          dispatch({
            type: "SET_ACTIVE_PAGE",
            payload: currentPage?.attributes.id || "",
          })
          dispatch({
            type: "ADD_TO_HISTORY",
            payload: { action: "Loaded page", pageState: loadedComponentTree },
          })
        },
      })

      if (event.target.type === "file") {
        event.target.value = ""
      }
    },
    [
      dispatch,
      componentOperations,
      state.activePage,
      loadPageFromJsonMutation,
      loadPageFromShortcodeMutation,
    ],
  )

  const onImportJson = useCallback(() => {
    jsonFileInputRef.current?.click()
  }, [jsonFileInputRef])

  const onImportShortcode = useCallback(() => {
    shortcodeFileInputRef.current?.click()
  }, [shortcodeFileInputRef])

  return {
    jsonFileInputRef,
    shortcodeFileInputRef,
    saveDropdownOpen,
    setSaveDropdownOpen,
    loadDropdownOpen,
    setLoadDropdownOpen,
    saveAsJSON,
    saveAsShortcode,
    saveAsHTML,
    saveAsSelfContainedHTML,
    previewExport,
    copyHtmlToClipboard,
    handleValidationProceed,
    handleValidationCancel,
    loadPage,
    onImportJson,
    onImportShortcode,
    validationDialogOpen,
    validationResult,
    pendingExportAction,
    anyExportPending,
    anyImportPending,
    isSavingJson: savePageAsJsonMutation.isPending,
    isSavingShortcode: savePageAsShortcodeMutation.isPending,
    isSavingHtml: savePageAsHtmlMutation.isPending,
    isLoadingJson: loadPageFromJsonMutation.isPending,
    isLoadingShortcode: loadPageFromShortcodeMutation.isPending,
  }
}
