"use client"

import { captureEvent } from "@/client/lib/observability"

import {
  Command as CommandIcon,
  CornerDownLeft,
  Search,
} from "lucide-react"
import type React from "react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/client/components/ui/dialog"
import { Input } from "@/client/components/ui/input"
import type { AppAction, AppState, Operations } from "@/client/features/app-state"
import { DiscardConfirmationDialog } from "@/client/features/page-builder/discard-confirmation-dialog"
import { useDiscardConfirmation } from "@/client/features/page-builder/hooks"
import { formatShortcut, KEYBOARD_SHORTCUTS } from "@/client/features/page-builder/keyboard-shortcuts"
import type { PageTemplateDisplaySummary } from "@/client/features/page-templates"
import type { ComponentCategory } from "@/client/features/types"
import { PageTemplatePreviewModal } from "@/client/features/page-templates/page-template-preview-modal"
import { validateHtmlExport, ValidationDialog, type ValidationResult } from "@/client/features/serializers"
import { cn } from "@/client/lib/utils"
import { useActionCommands } from "./use-action-commands"
import { useInsertComponentCommands } from "./use-insert-component-commands"
import { usePageTemplateCommands } from "./use-page-template-commands"
import { useJumpToComponentCommands } from "./use-jump-to-component-commands"

export type PaletteCommand = Readonly<{
  id: string
  group: string
  label: string
  description?: string
  keywords?: ReadonlyArray<string>
  icon?: React.ReactNode
  onSelect: () => void
  category?: ComponentCategory
  /** When true, the command cannot be triggered (an export/import is in flight). */
  disabled?: boolean
}>

export const CommandPalette: React.FC<
  Readonly<{
    open: boolean
    onOpenChange: (open: boolean) => void
    state: AppState
    dispatch: React.Dispatch<AppAction>
    componentOperations: Operations
    templates: ReadonlyArray<PageTemplateDisplaySummary>
    onApplyPageTemplate: (templateId: string) => void
    onSaveAsJson: () => void
    onSaveAsShortcode: () => void
    onSaveAsHtml: () => void
    onSaveAsSelfContainedHtml?: () => void
    onPreviewExport: () => void
    onCopyHtml: () => void
    onImportJson: () => void
    onImportShortcode: () => void
    onDiscardChanges: () => void
    onOpenAIAssistant?: () => void
    onDuplicatePage: () => void
    onToggleToolbar?: () => void
    onOpenKeyboardShortcuts?: () => void
    /** Whether the matching export/import mutation is currently in flight. */
    isSavingJson?: boolean
    isSavingShortcode?: boolean
    isSavingHtml?: boolean
    isLoadingJson?: boolean
    isLoadingShortcode?: boolean
  }>
> = ({
  open,
  onOpenChange,
  state,
  dispatch,
  componentOperations,
  templates,
  onApplyPageTemplate,
  onSaveAsJson,
  onSaveAsShortcode,
  onSaveAsHtml,
  onSaveAsSelfContainedHtml,
  onPreviewExport,
  onCopyHtml,
  onImportJson,
  onImportShortcode,
  onOpenAIAssistant,
  onDuplicatePage,
  onToggleToolbar,
  onOpenKeyboardShortcuts,
  isSavingJson = false,
  isSavingShortcode = false,
  isSavingHtml = false,
  isLoadingJson = false,
  isLoadingShortcode = false,
}) => {
  const [search, setSearch] = useState("")
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [insertComponentSearch, setInsertComponentSearch] = useState("")
  const [activeIndex, setActiveIndex] = useState(0)
  const [previewTemplateId, setPreviewTemplateId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) captureEvent("command_palette_opened")
    if (!open) return
    setSearch("")
    setInsertComponentSearch("")
    setActiveIndex(0)
    const id = window.setTimeout(() => inputRef.current?.focus(), 0)
    return () => window.clearTimeout(id)
  }, [open])

  // Discard confirmation, shared with the toolbar so both surfaces behave alike.
  const {
    showConfirmation: showDiscardConfirmation,
    askBeforeDiscard,
    handleDiscardWithConfirmation,
    handleConfirm: handleDiscardConfirm,
    handleCancel: handleDiscardCancel,
    handleAskBeforeDiscardChange,
  } = useDiscardConfirmation(dispatch, state)

  const [validationDialogOpen, setValidationDialogOpen] = useState(false)
  const [pendingExportAction, setPendingExportAction] = useState<"preview" | "copy" | null>(null)
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null)

  const runValidation = (action: "preview" | "copy") => {
    const validation = validateHtmlExport(state.componentTree, window.location.origin)
    if (!validation.hasErrors && !validation.hasWarnings) {
      handleValidationProceedForAction(action)
      return
    }
    setValidationResult(validation)
    setPendingExportAction(action)
    setValidationDialogOpen(true)
    onOpenChange(false)
  }

  const handleValidationProceedForAction = (action: "preview" | "copy") => {
    if (action === "preview") {
      captureEvent("export_initiated", { type: "preview" }); onPreviewExport()
    } else if (action === "copy") {
      onCopyHtml()
    }
  }

  const handleValidationProceed = () => {
    if (pendingExportAction) {
      handleValidationProceedForAction(pendingExportAction)
    }
    setValidationDialogOpen(false)
    setPendingExportAction(null)
    setValidationResult(null)
  }

  // Command-group hooks, each with explicit dependencies.
  const actionCommands = useActionCommands({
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
  })

  const insertComponentCommands = useInsertComponentCommands({
    state,
    componentOperations,
  })

  const pageTemplateCommands = usePageTemplateCommands({
    templates,
    onApplyPageTemplate,
  })

  const jumpToComponentCommands = useJumpToComponentCommands({
    state,
    componentOperations,
  })

  const commands = useMemo<ReadonlyArray<PaletteCommand>>(
    () => [...actionCommands, ...insertComponentCommands, ...pageTemplateCommands, ...jumpToComponentCommands],
    [actionCommands, insertComponentCommands, pageTemplateCommands, jumpToComponentCommands],
  )

  const filteredCommands = useMemo(() => {
    const term = search.trim().toLowerCase()
    const insertTerm = insertComponentSearch.trim().toLowerCase()
    if (!term && !insertTerm) return commands
    return commands.filter((command) => {
      // For insert component commands, also check the insert component search term
      if (command.group === "Insert component" && insertTerm) {
        const insertHaystack = [command.label, command.description ?? "", ...(command.keywords ?? []), command.category ?? ""]
          .join(" ")
          .toLowerCase()
        if (!insertHaystack.includes(insertTerm)) return false
      }
      // Global search term
      if (term) {
        const haystack = [command.label, command.description ?? "", ...(command.keywords ?? [])]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(term)) return false
      }
      return true
    })
  }, [commands, search, insertComponentSearch])

  // Precompute id -> index once per filter pass instead of calling
  // filteredCommands.indexOf(command) inside the render loop (O(n) per row,
  // O(n^2) per render on every keystroke).
  const commandIndexById = useMemo(() => {
    const map = new Map<string, number>()
    filteredCommands.forEach((command, index) => map.set(command.id, index))
    return map
  }, [filteredCommands])

  const groupedCommands = useMemo(() => {
    const groups = new Map<string, PaletteCommand[]>()
    for (const command of filteredCommands) {
      // For "Insert component" group, create subgroups by category
      if (command.group === "Insert component" && command.category) {
        const subGroup = `Insert component: ${command.category}`
        const list = groups.get(subGroup) ?? []
        list.push(command)
        groups.set(subGroup, list)
      } else {
        const list = groups.get(command.group) ?? []
        list.push(command)
        groups.set(command.group, list)
      }
    }
    return Array.from(groups.entries())
  }, [filteredCommands])

  useEffect(() => {
    setActiveIndex(0)
  }, [search, insertComponentSearch])

  const runCommand = useCallback(
    (command: PaletteCommand | undefined) => {
      if (!command || command.disabled) return
      command.onSelect()
      onOpenChange(false)
    },
    [onOpenChange],
  )

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setActiveIndex((index) => Math.min(index + 1, filteredCommands.length - 1))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === "Enter") {
      event.preventDefault()
      if (event.shiftKey) {
        // Shift+Enter: preview template
        const command = filteredCommands[activeIndex]
        if (command?.id.startsWith("page-template-")) {
          const templateId = command.id.replace("page-template-", "")
          setPreviewTemplateId(templateId)
        }
      } else {
        runCommand(filteredCommands[activeIndex])
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby="command-palette-description"
        className="grid h-[min(70vh,34rem)] w-[min(90vw,36rem)] grid-rows-[auto_1fr_auto] p-0"
      >
        <DialogHeader className="border-b-0">
          <DialogTitle className="sr-only">Command palette</DialogTitle>
          <p id="command-palette-description" className="sr-only">
            Search actions, components, and templates, then press Enter to run the highlighted command.
          </p>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={inputRef}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search actions, components, and templates…"
              className="h-11 border-0 pl-10 text-sm shadow-none focus-visible:ring-0"
            />
          </div>
        </DialogHeader>

        <div className="overflow-y-auto border-t px-2 py-2">
          {filteredCommands.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No matching commands.</p>
          ) : (
            groupedCommands.map(([group, groupCommands]) => (
              <div key={group} className="mb-2">
                <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {group}
                </p>
                {group.startsWith("Insert component:") && (
                  <div className="px-2 pb-2">
                    <Input
                      value={insertComponentSearch}
                      onChange={(event) => setInsertComponentSearch(event.target.value)}
                      placeholder={`Filter ${group.replace("Insert component: ", "")} components…`}
                      className="h-8 text-sm"
                      aria-label={`Filter ${group} components`}
                    />
                  </div>
                )}
                {groupCommands.map((command) => {
                  const index = commandIndexById.get(command.id) ?? 0
                  const isActive = index === activeIndex
                  return (
                    <button
                      key={command.id}
                      type="button"
                      disabled={command.disabled}
                      aria-disabled={command.disabled || undefined}
                      aria-label={`${command.label}${command.description ? `, ${command.description}` : ""}`}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => runCommand(command)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm",
                        isActive ? "bg-muted text-foreground" : "text-foreground/90 hover:bg-muted/60",
                        command.disabled && "opacity-50 cursor-not-allowed disabled:opacity-50 disabled:cursor-not-allowed",
                      )}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center text-muted-foreground">
                        {command.icon}
                      </span>
                      <span className="min-w-0 flex-1 truncate">
                        {command.label}
                        {command.description ? (
                          <span className="ml-2 truncate text-xs text-muted-foreground">{command.description}</span>
                        ) : null}
                      </span>
                      {isActive ? <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> : null}
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t px-3 py-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <CommandIcon className="h-3 w-3" /> K to toggle
          </span>
          <span>↑↓ to navigate · ↵ to run · ⇧↵ to preview · Esc to close</span>
        </div>
      </DialogContent>

      <PageTemplatePreviewModal
        templateId={previewTemplateId ?? ""}
        isOpen={previewTemplateId !== null}
        onClose={() => setPreviewTemplateId(null)}
        onApplyPageTemplate={(templateId) => {
          onApplyPageTemplate(templateId)
          onOpenChange(false)
        }}
      />

      <ValidationDialog
        validation={validationResult ?? { issues: [], hasErrors: false, hasWarnings: false }}
        onProceed={handleValidationProceed}
        onCancel={() => {
          setValidationDialogOpen(false)
          setPendingExportAction(null)
          setValidationResult(null)
        }}
        isOpen={validationDialogOpen}
        onOpenChange={setValidationDialogOpen}
      />

      {/* Discard Confirmation Dialog */}
      <DiscardConfirmationDialog
        open={showDiscardConfirmation}
        askBeforeDiscard={askBeforeDiscard}
        onCancel={handleDiscardCancel}
        onConfirm={handleDiscardConfirm}
        onAskBeforeDiscardChange={handleAskBeforeDiscardChange}
      />
    
      <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Keyboard shortcuts</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 text-sm">
            {KEYBOARD_SHORTCUTS.map((s) => (
              <div key={s.label} className="flex items-center justify-between gap-4">
                <span>{s.label}</span>
                <kbd className="rounded border bg-muted px-2 py-0.5 font-mono text-xs">
                  {formatShortcut(s.keys, { shift: "shift" in s && s.shift })}
                </kbd>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

    </Dialog>
  )
}
