"use client"

import { useCallback, useMemo } from "react"
import type { AppAction, AppState } from "@/client/features/app-state"
import { formatShortcut } from "@/client/features/page-builder/keyboard-shortcuts"
import { toast } from "@/client/components/ui/use-toast"
import {
  Command as CommandIcon,
  Copy,
  Download,
  Eye,
  FileJson,
  FileText,
  MonitorPlay,
  Pencil,
  Redo2,
  RotateCcw,
  Undo2,
  Upload,
  Bot,
  MessageCircle,
  Maximize,
} from "lucide-react"
import { developerContactUrl } from "@/shared/features/site-contact"
import type { PaletteCommand } from "./command-palette"

export function useActionCommands({
  state,
  dispatch,
  handleDiscardWithConfirmation,
  onSaveAsJson,
  onSaveAsShortcode,
  onSaveAsHtml,
  onSaveAsSelfContainedHtml,
  onImportJson,
  onImportShortcode,
  onOpenAIAssistant,
  onDuplicatePage,
  onToggleToolbar,
  onOpenKeyboardShortcuts,
  onOpenChange,
  setShortcutsOpen,
  isSavingJson,
  isSavingShortcode,
  isSavingHtml,
  isLoadingJson,
  isLoadingShortcode,
  runValidation,
}: {
  state: AppState
  dispatch: React.Dispatch<AppAction>
  handleDiscardWithConfirmation: () => void
  onSaveAsJson: () => void
  onSaveAsShortcode: () => void
  onSaveAsHtml: () => void
  onSaveAsSelfContainedHtml?: () => void
  onImportJson: () => void
  onImportShortcode: () => void
  onOpenAIAssistant?: () => void
  onDuplicatePage: () => void
  onToggleToolbar?: () => void
  onOpenKeyboardShortcuts?: () => void
  onOpenChange: (open: boolean) => void
  setShortcutsOpen: (open: boolean) => void
  isSavingJson?: boolean
  isSavingShortcode?: boolean
  isSavingHtml?: boolean
  isLoadingJson?: boolean
  isLoadingShortcode?: boolean
  runValidation: (action: "preview" | "copy") => void
}): ReadonlyArray<PaletteCommand> {
  const canUndo = state.currentHistoryIndex > 0
  const canRedo = state.currentHistoryIndex < state.history.length - 1

  const jumpToHistory = useCallback(
    (index: number) => {
      const entry = state.history[index]
      if (!entry) return
      const wasUndo = index < state.currentHistoryIndex
      dispatch({ type: "SET_PAGES", payload: JSON.parse(JSON.stringify(entry.pageState)) })
      dispatch({ type: "SET_CURRENT_HISTORY_INDEX", payload: index })
      dispatch({ type: "SET_HISTORY_PREVIEW_INDEX", payload: null })
      dispatch({ type: "SET_ORIGINAL_HISTORY_STATE", payload: null })
      toast({ title: wasUndo ? "Undid last change" : "Redid change" })
    },
    [dispatch, state.currentHistoryIndex, state.history],
  )

  return useMemo<ReadonlyArray<PaletteCommand>>(() => {
    const actionCommands: PaletteCommand[] = [
      {
        id: "action-toggle-mode",
        group: "Actions",
        label: state.pageBuilderMode === "edit" ? "Switch to preview mode" : "Switch to edit mode",
        keywords: ["preview", "edit", "mode"],
        icon: state.pageBuilderMode === "edit" ? <MonitorPlay className="h-4 w-4" /> : <Pencil className="h-4 w-4" />,
        onSelect: () =>
          dispatch({
            type: "SET_PAGE_BUILDER_MODE",
            payload: state.pageBuilderMode === "edit" ? "preview" : "edit",
          }),
      },
      {
        id: "action-undo",
        group: "Actions",
        label: "Undo last change",
        description: canUndo ? formatShortcut("Z") : "Nothing to undo",
        keywords: ["undo", "back", "history"],
        icon: <Undo2 className="h-4 w-4" />,
        onSelect: () => {
          if (canUndo) jumpToHistory(state.currentHistoryIndex - 1)
        },
      },
      {
        id: "action-redo",
        group: "Actions",
        label: "Redo change",
        description: canRedo ? formatShortcut("Z", { shift: true }) : "Nothing to redo",
        keywords: ["redo", "forward", "history"],
        icon: <Redo2 className="h-4 w-4" />,
        onSelect: () => {
          if (canRedo) jumpToHistory(state.currentHistoryIndex + 1)
        },
      },
      {
        id: "action-keyboard-shortcuts",
        group: "Actions",
        label: "Keyboard shortcuts",
        keywords: ["keyboard", "shortcuts", "help", "cheatsheet", "hotkeys"],
        icon: <CommandIcon className="h-4 w-4" />,
        onSelect: () => setShortcutsOpen(true),
      },
      {
        id: "action-discard",
        group: "Actions",
        label: "Discard all changes",
        keywords: ["discard", "reset", "revert"],
        icon: <RotateCcw className="h-4 w-4" />,
        onSelect: handleDiscardWithConfirmation,
      },
      {
        id: "action-save-json",
        group: "Actions",
        label: "Save page as JSON",
        keywords: ["save", "export", "json", "download"],
        icon: <FileJson className="h-4 w-4" />,
        onSelect: onSaveAsJson,
        disabled: isSavingJson,
      },
      {
        id: "action-save-shortcode",
        group: "Actions",
        label: "Save page as Shortcode",
        keywords: ["save", "export", "shortcode", "download"],
        icon: <FileText className="h-4 w-4" />,
        onSelect: onSaveAsShortcode,
        disabled: isSavingShortcode,
      },
      {
        id: "action-save-html",
        group: "Actions",
        label: "Export page as HTML",
        keywords: ["export", "html", "download"],
        icon: <Download className="h-4 w-4" />,
        onSelect: onSaveAsHtml,
        disabled: isSavingHtml,
      },
      {
        id: "action-save-html-self-contained",
        group: "Actions",
        label: "Export self-contained HTML",
        description: "Inline CSS, embed images, and bundle React locally",
        keywords: ["export", "html", "download", "self-contained", "offline", "base64"],
        icon: <Download className="h-4 w-4" />,
        onSelect: onSaveAsSelfContainedHtml ?? onSaveAsHtml,
        disabled: isSavingHtml,
      },
      {
        id: "action-preview-export",
        group: "Actions",
        label: "Preview export",
        keywords: ["preview", "export", "html", "validate"],
        icon: <Eye className="h-4 w-4" />,
        onSelect: () => runValidation("preview"),
      },
      {
        id: "action-copy-html",
        group: "Actions",
        label: "Copy HTML to clipboard",
        keywords: ["copy", "html", "clipboard", "export"],
        icon: <Copy className="h-4 w-4" />,
        onSelect: () => runValidation("copy"),
      },
      {
        id: "action-import-json",
        group: "Actions",
        label: "Import page from JSON",
        keywords: ["import", "load", "json", "upload"],
        icon: <Upload className="h-4 w-4" />,
        onSelect: onImportJson,
        disabled: isLoadingJson,
      },
      {
        id: "action-import-shortcode",
        group: "Actions",
        label: "Import page from Shortcode",
        keywords: ["import", "load", "shortcode", "upload"],
        icon: <Upload className="h-4 w-4" />,
        onSelect: onImportShortcode,
        disabled: isLoadingShortcode,
      },
      ...(onOpenAIAssistant
        ? [
            {
              id: "action-open-ai-assistant",
              group: "Actions",
              label: "Open AI Assistant",
              keywords: ["ai", "assistant", "prompt", "chat"],
              icon: <Bot className="h-4 w-4" />,
              onSelect: onOpenAIAssistant,
            },
          ]
        : []),
      {
        id: "action-contact-developer",
        group: "Actions",
        label: "Contact the developer",
        keywords: ["contact", "feedback", "bug", "support", "developer", "help", "github", "issue"],
        icon: <MessageCircle className="h-4 w-4" />,
        onSelect: () => {
          window.open(developerContactUrl, "_blank", "noopener,noreferrer")
        },
      },
      {
        id: "action-duplicate-page",
        group: "Actions",
        label: "Duplicate page",
        keywords: ["duplicate", "copy", "page", "clone"],
        icon: <Copy className="h-4 w-4" />,
        onSelect: onDuplicatePage,
      },
      ...(onToggleToolbar
        ? [
            {
              id: "action-toggle-toolbar",
              group: "Actions",
              label: "Toggle toolbar",
              description: "Show or hide the floating toolbar",
              keywords: ["toolbar", "minimize", "maximize", "hide", "show"],
              icon: <Maximize className="h-4 w-4" />,
              onSelect: onToggleToolbar,
            },
          ]
        : []),
      {
        id: "keyboard-shortcuts",
        group: "Actions",
        label: "Keyboard shortcuts",
        description: "Show all keyboard shortcuts",
        keywords: ["shortcuts", "help", "cheatsheet", "?"],
        icon: <CommandIcon className="h-4 w-4" />,
        onSelect: () => {
          onOpenKeyboardShortcuts?.()
          onOpenChange(false)
        },
      },
    ]
    return actionCommands
  }, [
    state.pageBuilderMode,
    state.currentHistoryIndex,
    canUndo,
    canRedo,
    dispatch,
    jumpToHistory,
    setShortcutsOpen,
    handleDiscardWithConfirmation,
    isSavingJson,
    isSavingShortcode,
    isSavingHtml,
    onSaveAsJson,
    onSaveAsShortcode,
    onSaveAsHtml,
    onSaveAsSelfContainedHtml,
    runValidation,
    onImportJson,
    onImportShortcode,
    isLoadingJson,
    isLoadingShortcode,
    onOpenAIAssistant,
    onDuplicatePage,
    onToggleToolbar,
    onOpenKeyboardShortcuts,
    onOpenChange,
  ])
}
