"use client"

import { Button } from "@/client/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger, POPOVER_PANEL_MAX_HEIGHT_CLASS } from "@/client/components/ui/popover"
import { Bot, Copy, Download, Eye, GripVertical, Keyboard, LayoutDashboard, MessageCircle, Palette, Settings } from "lucide-react"
import type React from "react"
import { useCallback, useId, useState } from "react"
import type { AppAction, AppNode } from "@/client/features/types"
import { serializeAppStateAsHtml, validateHtmlExport, ValidationDialog, type ValidationResult } from "@/client/features/serializers"
import { DraggablePanel } from "@/client/features/page-builder/draggable-panel"
import { useFieldDraft } from "@/client/features/page-builder/field-draft"
import { toast } from "@/client/components/ui/use-toast"
import { isPromptAssistEnabled } from "@/shared/features/prompt-assist"
import { developerContactUrl } from "@/shared/features/site-contact"

type ToolbarSettingsPopoverProps = Readonly<{
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  toolbarLayout: "horizontal" | "vertical"
  onToolbarLayoutChange: (layout: "horizontal" | "vertical") => void
  pageTitle: string
  onPageTitleChange: (title: string) => void
  pageComponent: AppNode
  children: React.ReactNode
  componentTree: ReadonlyArray<AppNode>
  dispatch: React.Dispatch<AppAction>
  promptAssistEnabled: boolean
  onBrowseTemplates?: () => void
  onDownloadHtml?: () => void
}>

/** Space kept between the settings panel and the viewport edge. */
const PANEL_VIEWPORT_MARGIN = 12

export const ToolbarSettingsPopover: React.FC<ToolbarSettingsPopoverProps> = ({
  isOpen,
  onOpenChange,
  toolbarLayout,
  onToolbarLayoutChange,
  pageTitle,
  onPageTitleChange,
  pageComponent,
  children,
  componentTree,
  dispatch,
  promptAssistEnabled,
  onBrowseTemplates,
  onDownloadHtml,
}) => {
  const [validationDialogOpen, setValidationDialogOpen] = useState(false)
  const [pendingExportAction, setPendingExportAction] = useState<"preview" | "copy" | "download" | null>(null)
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null)

  // Unique ids so labels associate with the popover fields, not the header title input.
  const pageTitleId = useId()
  const pagePathId = useId()
  const pageDescriptionId = useId()
  const pageFaviconId = useId()
  const pageOgImageId = useId()
  const pageCanonicalUrlId = useId()
  const pageCustomHeadId = useId()
  const pageCustomCssId = useId()
  const pageCustomJsId = useId()

  const currentPage = pageComponent

  // Local draft committed on Enter/blur, so a title edit does not dispatch
  // (and add a history entry) for every keystroke.
  const pageTitleDraft = useFieldDraft(pageTitle, onPageTitleChange)

  // Page fields are committed on blur (and Enter for single-line inputs) so a
  // multi-character edit produces a single history entry instead of one per
  // keystroke. Multi-line fields (description, custom head/CSS/JS) do not
  // commit on Enter, since Enter means a newline there.
  const commitPageField = useCallback(
    (attribute: string, value: string) => {
      const componentId = currentPage?.attributes.id ?? ""
      if (!componentId) return
      dispatch({ type: "UPDATE_COMPONENT", payload: { componentId, updates: { attributes: { [attribute]: value } } } })
    },
    [currentPage, dispatch],
  )

  const pathDraft = useFieldDraft(currentPage?.attributes.path ?? "", (value) => {
    commitPageField("path", value)
  })

  const descriptionDraft = useFieldDraft(currentPage?.attributes.description ?? "", (value) => {
    commitPageField("description", value)
  }, { commitOnEnter: false })

  const faviconDraft = useFieldDraft(currentPage?.attributes.favicon ?? "", (value) => {
    commitPageField("favicon", value)
  })

  const ogImageDraft = useFieldDraft(currentPage?.attributes.ogImage ?? "", (value) => {
    commitPageField("ogImage", value)
  })

  const canonicalUrlDraft = useFieldDraft(currentPage?.attributes.canonicalUrl ?? "", (value) => {
    commitPageField("canonicalUrl", value)
  })

  const customHeadDraft = useFieldDraft(
    Array.isArray(currentPage?.attributes.customHead) ? currentPage.attributes.customHead.join("\n") : (currentPage?.attributes.customHead ?? ""),
    (value) => {
      commitPageField("customHead", value)
    },
    { commitOnEnter: false },
  )

  const customCssDraft = useFieldDraft(
    Array.isArray(currentPage?.attributes.customCss) ? currentPage.attributes.customCss.join("\n") : (currentPage?.attributes.customCss ?? ""),
    (value) => {
      commitPageField("customCss", value)
    },
    { commitOnEnter: false },
  )

  const customJsDraft = useFieldDraft(
    Array.isArray(currentPage?.attributes.customJs) ? currentPage.attributes.customJs.join("\n") : (currentPage?.attributes.customJs ?? ""),
    (value) => {
      commitPageField("customJs", value)
    },
    { commitOnEnter: false },
  )

  const runValidation = (action: "preview" | "copy" | "download") => {
    const validation = validateHtmlExport(componentTree, window.location.origin)
    if (!validation.hasErrors && !validation.hasWarnings) {
      handleValidationProceedForAction(action)
      return
    }
    setValidationResult(validation)
    setPendingExportAction(action)
    setValidationDialogOpen(true)
    onOpenChange(false)
  }

  const handleValidationProceedForAction = (action: "preview" | "copy" | "download") => {
    if (action === "preview") {
      const html = serializeAppStateAsHtml(componentTree, { assetBaseUrl: window.location.origin })
      const blob = new Blob([html], { type: "text/html" })
      const url = URL.createObjectURL(blob)
      const previewWindow = window.open(url, "_blank")
      if (!previewWindow) {
        toast({
          title: "Preview blocked",
          description: "Please allow popups for this site to preview the export.",
          variant: "destructive",
        })
        URL.revokeObjectURL(url)
      }
    } else if (action === "copy") {
      const html = serializeAppStateAsHtml(componentTree, { assetBaseUrl: window.location.origin })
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
    } else if (action === "download") {
      onDownloadHtml?.()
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

  return (
    <Popover open={isOpen} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        // The panel inside draws its own chrome and can be dragged away from this
        // shell, so the shell must be invisible and click-through to leave no ghost.
        className="pointer-events-none w-[28rem] max-w-[calc(100vw-1.5rem)] border-0 bg-transparent p-0 shadow-none"
        align="start"
        sideOffset={8}
        collisionPadding={PANEL_VIEWPORT_MARGIN}
      >
        <DraggablePanel
          className={POPOVER_PANEL_MAX_HEIGHT_CLASS}
          dragLabel="Drag settings panel"
          viewportMargin={PANEL_VIEWPORT_MARGIN}
          header={
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Settings
            </h2>
          }
        >
          <div data-testid="settings-panel-body" className="p-4 space-y-4 overflow-y-auto overflow-x-hidden break-words">
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Page</h3>
              <div className="space-y-2">
                <label htmlFor={pageTitleId} className="text-sm font-medium">
                  Page Title
                </label>
                <input
                  id={pageTitleId}
                  type="text"
                  value={pageTitleDraft.value}
                  onChange={(e) => pageTitleDraft.changeDraft(e.target.value)}
                  onKeyDown={pageTitleDraft.handleKeyDown}
                  onBlur={pageTitleDraft.handleBlur}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 bg-transparent text-sm font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Enter page title"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor={pagePathId} className="text-sm font-medium">
                  Path
                </label>
                <input
                  id={pagePathId}
                  type="text"
                  value={pathDraft.value}
                  onChange={(e) => pathDraft.changeDraft(e.target.value)}
                  onKeyDown={pathDraft.handleKeyDown}
                  onBlur={pathDraft.handleBlur}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="/about"
                  data-testid="page-path-input"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor={pageDescriptionId} className="text-sm font-medium">
                  Description (SEO)
                </label>
                <textarea
                  id={pageDescriptionId}
                  value={descriptionDraft.value}
                  onChange={(e) => descriptionDraft.changeDraft(e.target.value)}
                  onBlur={descriptionDraft.handleBlur}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Enter page description for SEO"
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor={pageFaviconId} className="text-sm font-medium">
                  Favicon URL
                </label>
                <input
                  id={pageFaviconId}
                  type="url"
                  value={faviconDraft.value}
                  onChange={(e) => faviconDraft.changeDraft(e.target.value)}
                  onBlur={faviconDraft.handleBlur}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="https://example.com/favicon.ico"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor={pageOgImageId} className="text-sm font-medium">
                  Open Graph Image
                </label>
                <input
                  id={pageOgImageId}
                  type="url"
                  value={ogImageDraft.value}
                  onChange={(e) => ogImageDraft.changeDraft(e.target.value)}
                  onBlur={ogImageDraft.handleBlur}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="https://example.com/og-image.png"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor={pageCanonicalUrlId} className="text-sm font-medium">
                  Canonical URL
                </label>
                <input
                  id={pageCanonicalUrlId}
                  type="url"
                  value={canonicalUrlDraft.value}
                  onChange={(e) => canonicalUrlDraft.changeDraft(e.target.value)}
                  onBlur={canonicalUrlDraft.handleBlur}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="https://example.com/page"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor={pageCustomHeadId} className="text-sm font-medium">
                  Custom {"<head>"} HTML
                </label>
                <textarea
                  id={pageCustomHeadId}
                  value={customHeadDraft.value}
                  onChange={(e) => customHeadDraft.changeDraft(e.target.value)}
                  onBlur={customHeadDraft.handleBlur}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 font-mono text-xs"
                  placeholder={`<meta name="analytics" content="...">&#10;<link rel="preconnect" href="https://fonts.googleapis.com">`}
                  rows={4}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor={pageCustomCssId} className="text-sm font-medium">
                  Custom CSS
                </label>
                <textarea
                  id={pageCustomCssId}
                  value={customCssDraft.value}
                  onChange={(e) => customCssDraft.changeDraft(e.target.value)}
                  onBlur={customCssDraft.handleBlur}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 font-mono text-xs"
                  placeholder={`/* Custom styles injected in export *&#47;&#10;:root { --custom-color: #123; }`}
                  rows={4}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor={pageCustomJsId} className="text-sm font-medium">
                  Custom JavaScript
                </label>
                <textarea
                  id={pageCustomJsId}
                  value={customJsDraft.value}
                  onChange={(e) => customJsDraft.changeDraft(e.target.value)}
                  onBlur={customJsDraft.handleBlur}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 font-mono text-xs"
                  placeholder={`// Custom JS injected in export&#10;console.log('Page loaded');`}
                  rows={4}
                />
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Toolbar</h3>
              <div className="space-y-2">
                <label className="text-sm font-medium">Layout</label>
                <div className="flex gap-2">
                  <Button
                    variant={toolbarLayout === "horizontal" ? "default" : "outline"}
                    size="sm"
                    className="flex-1"
                    onClick={() => onToolbarLayoutChange("horizontal")}
                  >
                    <LayoutDashboard className="h-3 w-3 mr-1" />
                    Horizontal
                  </Button>
                  <Button
                    variant={toolbarLayout === "vertical" ? "default" : "outline"}
                    size="sm"
                    className="flex-1"
                    onClick={() => onToolbarLayoutChange("vertical")}
                  >
                    <GripVertical className="h-3 w-3 mr-1" />
                    Vertical
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Shortcuts</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Keyboard className="h-3 w-3 shrink-0" />
                  <kbd className="px-2 py-1 bg-muted rounded text-xs font-mono">⌘K</kbd>
                  <span>Command Palette</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Keyboard className="h-3 w-3 shrink-0" />
                  <kbd className="px-2 py-1 bg-muted rounded text-xs font-mono">⌘S</kbd>
                  <span>Save Page</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Keyboard className="h-3 w-3 shrink-0" />
                  <kbd className="px-2 py-1 bg-muted rounded text-xs font-mono">⌘Z</kbd>
                  <span>Undo</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Keyboard className="h-3 w-3 shrink-0" />
                  <kbd className="px-2 py-1 bg-muted rounded text-xs font-mono">⌘⇧Z</kbd>
                  <span>Redo</span>
                </div>
              </div>
            </div>

            {isPromptAssistEnabled() ? (
            <div className="space-y-3 pt-2 border-t">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">AI Assistant</h3>
              <div className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={promptAssistEnabled}
                    onChange={(e) => dispatch({ type: "SET_PROMPT_ASSIST_ENABLED", payload: e.target.checked })}
                    className="h-4 w-4 rounded border-input bg-background text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  />
                  <span className="text-sm font-medium">Enable AI Assistant</span>
                </label>
                <p className="text-xs text-muted-foreground ml-6">
                  When enabled, the AI Assistant chat bubble appears in the bottom-right corner.
                  Use it to describe a page and get a template with drafted content and tuned design.
                </p>
                <div className="text-xs text-muted-foreground ml-6 space-y-1 border-l border-muted/50 pl-3">
                  <p><strong>How to use:</strong></p>
                  <p>1. Click the <Bot className="h-3 w-3 inline-block align-middle mr-1" /> button in the toolbar or press <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-mono">⌘K</kbd> and search &quot;Open AI Assistant&quot;</p>
                  <p>2. Describe the page you want in plain language (e.g., &quot;A landing page for a coffee shop with menu and contact info&quot;)</p>
                  <p>3. The assistant picks a template, drafts copy, and tunes the design</p>
                  <p>4. Review the proposal and click &quot;Apply&quot; to add it to your page</p>
                  <p><strong>Requires:</strong> Deployment flag <code className="bg-muted px-1 rounded break-all">NEXT_PUBLIC_PROMPT_ASSIST_ENABLED=1</code> and an AI provider (TypeSafe Jev or OpenAI) configured in <code className="bg-muted px-1 rounded break-all">.env.local</code></p>
                </div>
              </div>
            </div>

            ) : null}

            <div className="space-y-3 pt-2 border-t">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</h3>
              <div className="flex flex-col gap-2">
                <Button variant="outline" size="sm" className="justify-start gap-2" onClick={() => { onOpenChange(false); onBrowseTemplates?.(); }}>
                  <Palette className="h-4 w-4" />
                  Browse Page Templates
                </Button>
                <Button variant="outline" size="sm" className="justify-start gap-2" onClick={() => runValidation("preview")}>
                  <Eye className="h-4 w-4" />
                  Preview Export
                </Button>
                <Button variant="outline" size="sm" className="justify-start gap-2" onClick={() => runValidation("copy")}>
                  <Copy className="h-4 w-4" />
                  Copy HTML to Clipboard
                </Button>
                <Button variant="outline" size="sm" className="justify-start gap-2" onClick={() => runValidation("download")}>
                  <Download className="h-4 w-4" />
                  Download as HTML
                </Button>
                <Button asChild variant="outline" size="sm" className="justify-start gap-2">
                  <a href={developerContactUrl} target="_blank" rel="noopener noreferrer" onClick={() => onOpenChange(false)}>
                    <MessageCircle className="h-4 w-4" />
                    Contact the developer
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </DraggablePanel>
      </PopoverContent>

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
    </Popover>
  )
}