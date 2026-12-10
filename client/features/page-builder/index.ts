// Public API for the page-builder module. Other modules (the app entry
// points, tests) import editor-facing operations, context, and controls from here.
export * from "@/client/features/design-components/editor-controls"
export {
  validateImportedFile,
  usePageOperations,
  useComponentOperations,
  useHistoryOperations,
} from "./hooks"
export { usePageImportExport } from "./use-page-import-export"
export { useStaleLockRecovery } from "./use-stale-lock-recovery"
export { Toolbar } from "./toolbar"
export { PageSwitcher } from "./page-switcher"
export { CanvasRenderer } from "./canvas-renderer"
export { PageViewport, type PageViewportDimensions } from "./page-viewport"


