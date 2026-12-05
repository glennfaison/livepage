import type React from "react"
import type { ReactNode } from "react"

export type PageBuilderMode = "edit" | "preview"

export type AppNodeTag = string

export type AppNode = Readonly<{
  tag: AppNodeTag
  attributes: Readonly<Record<string, string>>
  children: ReadonlyArray<AppNode | string>
}>

export type HistoryEntry = Readonly<{
  id: string
  action: string
  timestamp: Date
  pageState: ReadonlyArray<AppNode>
}>

export type AppState = Readonly<{
  componentTree: ReadonlyArray<AppNode>
  activePage: string
  selectedComponentId: string
  selectedComponentAncestors: ReadonlyArray<AppNode>
  pageBuilderMode: PageBuilderMode
  toolbarMinimized: boolean
  showToolbar: boolean
  promptAssistEnabled: boolean
  history: ReadonlyArray<HistoryEntry>
  currentHistoryIndex: number
  historyPreviewIndex: number | null
  originalHistoryState: ReadonlyArray<AppNode> | null
  stale: boolean
}>

/**
 * The slice of app state persisted in browser storage. A `null` field means
 * "not stored", so hydration keeps the reducer's default for it.
 *
 * The document is persisted as a revisioned envelope `{ rev, componentTree }`
 * (see hooks.ts). Legacy records without `rev` load as rev 0. UI fields
 * (`activePage`, `pageBuilderMode`, `toolbarMinimized`) are stored under a
 * separate last-write-wins key and are not part of this type.
 */
export type PersistedSession = Readonly<{
  componentTree: ReadonlyArray<AppNode> | null
  promptAssistEnabled: boolean | null
}>

export type AppAction =
  | Readonly<{ type: "SET_PAGES"; payload: ReadonlyArray<AppNode> }>
  | Readonly<{ type: "ADD_PAGE"; payload: AppNode }>
  | Readonly<{ type: "UPDATE_PAGE"; payload: Readonly<{ id: string; updates: Partial<AppNode> }> }>
  | Readonly<{ type: "SET_ACTIVE_PAGE"; payload: string }>
  | Readonly<{
      type: "INSERT_COMPONENT"
      payload: Readonly<{ newComponent?: AppNode; newComponentTag?: AppNodeTag; parentId?: string; index?: number }>
    }>
  | Readonly<{ type: "UPDATE_COMPONENT"; payload: Readonly<{ componentId: string; updates: Partial<AppNode> }> }>
  | Readonly<{ type: "REMOVE_COMPONENT"; payload: Readonly<{ componentId: string }> }>
  | Readonly<{ type: "REPLACE_COMPONENT"; payload: Readonly<{ oldComponentId: string; newComponent?: AppNode; newComponentTag?: AppNodeTag; historyDescription?: string }> }>
  | Readonly<{ type: "DUPLICATE_COMPONENT"; payload: Readonly<{ componentId: string; parentId?: string }> }>
  | Readonly<{ type: "PASTE_COMPONENT"; payload: Readonly<{ copied: AppNode; selectedId: string }> }>
  | Readonly<{ type: "MOVE_COMPONENT"; payload: Readonly<{ componentId: string; newParentId: string; index?: number }> }>
  | Readonly<{ type: "SET_SELECTED_COMPONENT"; payload: string }>
  | Readonly<{ type: "SET_SELECTED_COMPONENT_ANCESTORS"; payload: string }>
  | Readonly<{ type: "SET_PAGE_BUILDER_MODE"; payload: PageBuilderMode }>
  | Readonly<{ type: "SET_TOOLBAR_MINIMIZED"; payload: boolean }>
  | Readonly<{ type: "SET_SHOW_TOOLBAR"; payload: boolean }>
  | Readonly<{ type: "SET_PROMPT_ASSIST_ENABLED"; payload: boolean }>
  | Readonly<{ type: "HYDRATE_FROM_STORAGE"; payload: PersistedSession }>
  | Readonly<{ type: "SET_STALE"; payload: boolean }>
  | Readonly<{ type: "ADD_TO_HISTORY"; payload: Readonly<{ action: string; pageState: ReadonlyArray<AppNode> }> }>
  | Readonly<{ type: "SET_CURRENT_HISTORY_INDEX"; payload: number }>
  | Readonly<{ type: "SET_HISTORY_PREVIEW_INDEX"; payload: number | null }>
  | Readonly<{ type: "SET_ORIGINAL_HISTORY_STATE"; payload: ReadonlyArray<AppNode> | null }>
  | Readonly<{ type: "RESTORE_FROM_HISTORY"; payload: Readonly<{ historyIndex: number }> }>
  | Readonly<{ type: "DISCARD_CHANGES" }>
  | Readonly<{ type: "DUPLICATE_PAGE" }>

export type SettingsValue = string | number | boolean | ReadonlyArray<string>
export type SettingsFormData = Readonly<Record<string, SettingsValue>>

type SettingsFieldBase = Readonly<{
  id: string
  description?: string
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
}>

type LabeledSettingsField = SettingsFieldBase &
  Readonly<{
    label: string
  }>

type ValueSettingsField<TType extends string, TValue, Extra extends object = object> = LabeledSettingsField &
  Readonly<{
    type: TType
    defaultValue: TValue
    getValue?: (node: AppNode) => TValue
    setValue?: (node: Partial<AppNode>, value: TValue) => AppNode
  }> &
  Extra

type NumberSettingsField = ValueSettingsField<
  "number",
  number,
  Readonly<{
    min?: number
    max?: number
    step?: number
    placeholder?: string
  }>
>

type BooleanSettingsField = ValueSettingsField<"boolean", boolean>

type TextSettingsField = ValueSettingsField<
  "text",
  string,
  Readonly<{
    placeholder?: string
  }>
>

type TextareaSettingsField = ValueSettingsField<
  "textarea",
  ReadonlyArray<string>,
  Readonly<{
    rows?: number
    placeholder?: string
    variant?: "function-body"
    functionName?: string
    functionParameters?: string
  }>
>

type SelectSettingsField = ValueSettingsField<
  "select",
  string,
  Readonly<{
    options?: ReadonlyArray<string>
    placeholder?: string
  }>
>

type MultiSelectSettingsField = ValueSettingsField<
  "multi-select",
  ReadonlyArray<string>,
  Readonly<{
    options?: ReadonlyArray<string>
    placeholder?: string
  }>
>

type ColorSettingsField = ValueSettingsField<
  "color",
  string,
  Readonly<{
    placeholder?: string
  }>
>

type GroupSettingsField = LabeledSettingsField &
  Readonly<{
    type: "group"
    collapsible?: boolean
    collapsed?: boolean
    fields: ReadonlyArray<SettingsField>
    defaultValue: never
  }>

type DividerSettingsField = SettingsFieldBase &
  Readonly<{
    type: "divider"
    label?: string
    defaultValue: never
  }>

export type SettingsField = Readonly<
  | NumberSettingsField
  | BooleanSettingsField
  | TextSettingsField
  | TextareaSettingsField
  | SelectSettingsField
  | MultiSelectSettingsField
  | ColorSettingsField
  | GroupSettingsField
  | DividerSettingsField
>

export type PrimitiveSettingsField = Exclude<SettingsField, GroupSettingsField | DividerSettingsField>

export type DataSourceId = string
export type DataSourceSettings = SettingsFormData

export interface DataSourceInfo {
  readonly id: DataSourceId
  readonly label: string
  readonly keywords: ReadonlyArray<string>
  readonly settings: ReadonlyArray<PrimitiveSettingsField>
  readonly Icon: ReactNode
  readonly tryConnection: (componentDataSourceSettings: Readonly<DataSourceSettings>) => Promise<unknown>
}

export type DataSourceInfoMap = Readonly<Record<DataSourceId, DataSourceInfo>>

export type Props = Readonly<{
  pageBuilderMode: PageBuilderMode
  component: AppNode
  parentTag?: AppNodeTag
  selectedComponentId: string
  selectedComponentAncestors: ReadonlyArray<AppNode>
  childClassName?: string
}>

export type EditModeProps = Readonly<Omit<Props, "pageBuilderMode"> & {
  pageBuilderMode: Extract<PageBuilderMode, "edit">
  onMouseMove?: React.MouseEventHandler<HTMLElement>
  onMouseLeave?: React.MouseEventHandler<HTMLElement>
  /** While a component is being dragged: the same pointer tracking as `onMouseMove`, which browsers do not fire during a drag. */
  onDragOver?: React.DragEventHandler<HTMLElement>
  onDragLeave?: React.DragEventHandler<HTMLElement>
}>

export type ViewModeProps = Readonly<Omit<Props, "pageBuilderMode"> & {
  pageBuilderMode: Extract<PageBuilderMode, "preview">
  isStandaloneHtmlExport?: boolean
}>

export type ComponentCategory = "Layout" | "Typography" | "Media" | "Data" | "Feedback" | "Navigation" | "Other"

export interface Metadata {
  readonly tag: string
  /** Whether app nodes with this tag can contain child app nodes. */
  readonly acceptsChildren?: boolean
  /** Parent tags that may contain this design component. */
  readonly allowedParentTags?: ReadonlyArray<AppNodeTag>
  /** Restricts which design-component tags this parent may contain. */
  readonly allowedChildTags?: ReadonlyArray<AppNodeTag>
  readonly label: string
  readonly category: ComponentCategory
  /** Human-readable summary shown in pickers and catalogs. */
  readonly description: string
  readonly keywords: string[]
  readonly Icon: ReactNode
  /**
   * The children a new instance of this component starts with. Text/content
   * components provide representative starter text; container and media/data
   * components start empty (`[]`) and are populated by the user.
   */
  readonly defaultChildren: ReadonlyArray<AppNode | string>
  readonly defaultAttributes?: Readonly<Record<string, unknown>>
  readonly attributes: ReadonlyArray<SettingsField>
  /** Browser-safe renderer used by previews and nested component rendering. */
  readonly PreviewModeComponent: React.ComponentType<ViewModeProps>
  readonly EditModeComponent: React.ComponentType<EditModeProps>
  /** HTML element used by the format-neutral HTML serializer. */
  readonly htmlTag?: string
  readonly htmlClassName?: string
}

export type Operations = Readonly<{
  setSelectedComponent: (componentId: string) => void
  updateComponent: (componentId: string, updates: Partial<AppNode>) => void
  removeComponent: (id: string) => void
  duplicateComponent?: (id: string) => void
  duplicatePage?: () => void
  moveComponent?: (componentId: string, newParentId: string, index?: number) => void
  addComponent: (args: { tag: string; parentId?: string; index?: number }) => void
  replaceComponent: (oldComponentId: string, newComponentTag: string) => void
  findComponentById: (components: ReadonlyArray<AppNode | string>, id: string) => AppNode | null
}>
