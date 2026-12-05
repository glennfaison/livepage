"use client"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/client/components/ui/dropdown-menu"
import { Input } from "@/client/components/ui/input"
import type { AppAction, AppNode } from "@/client/features/types"
import { useFieldDraft } from "./field-draft"
import { Check, ChevronDown } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"
import type { Dispatch, MouseEvent, ReactNode } from "react"

const PAGE_MENU_OPEN_DELAY_MS = 200

type PageRouteNode = {
  segment: string
  path: string
  pages: AppNode[]
  children: Map<string, PageRouteNode>
}

function buildPageRouteTree(pages: ReadonlyArray<AppNode>) {
  const rootPages: AppNode[] = []
  const routes = new Map<string, PageRouteNode>()

  for (const page of pages) {
    const segments = (page.attributes.path ?? "").trim().split("/").filter(Boolean)
    if (segments.length === 0) {
      rootPages.push(page)
      continue
    }

    let siblings = routes
    let path = ""
    for (const [index, segment] of segments.entries()) {
      path += `/${segment}`
      let route = siblings.get(segment)
      if (!route) {
        route = { segment, path, pages: [], children: new Map() }
        siblings.set(segment, route)
      }
      if (index === segments.length - 1) route.pages.push(page)
      siblings = route.children
    }
  }

  return { rootPages, routes: [...routes.values()] }
}

export function PageSwitcher({
  componentTree,
  activePageId,
  dispatch,
  pageTitle,
  onPageTitleChange,
}: Readonly<{
  componentTree: ReadonlyArray<AppNode>
  activePageId?: string
  dispatch: Dispatch<AppAction>
  pageTitle: string
  onPageTitleChange: (title: string) => void
}>) {
  const pages = componentTree.filter((node) => node.tag === "page")
  const { rootPages, routes } = buildPageRouteTree(pages)
  const activePage = pages.find((page) => page.attributes.id === activePageId) ?? pages[0]
  const activePageTitle = activePage?.attributes.title || activePage?.attributes.id || ""
  const [isEditing, setIsEditing] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const pageTitleHelpId = useId()
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const titleDraft = useFieldDraft(pageTitle || activePageTitle, onPageTitleChange)
  const startEditing = () => {
    if (openTimer.current !== null) {
      clearTimeout(openTimer.current)
      openTimer.current = null
    }
    setIsOpen(false)
    setIsEditing(true)
  }

  useEffect(
    () => () => {
      if (openTimer.current !== null) clearTimeout(openTimer.current)
    },
    [],
  )

  if (pages.length === 0) return null

  if (isEditing) {
    return (
      <Input
        autoFocus
        id="page-title"
        value={titleDraft.value}
        onChange={(event) => titleDraft.changeDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            titleDraft.revert()
            setIsEditing(false)
            return
          }
          titleDraft.handleKeyDown(event)
          if (event.key === "Enter") setIsEditing(false)
        }}
        onBlur={() => {
          titleDraft.handleBlur()
          setIsEditing(false)
        }}
        aria-label="Page title"
        placeholder="Page Title"
        className="h-8 w-full min-w-0 max-w-full border-0 bg-transparent px-0 text-lg font-semibold shadow-none focus-visible:ring-0 sm:max-w-sm"
      />
    )
  }

  const handleTriggerClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    if (event.detail === 2) {
      startEditing()
      return
    }
    if (openTimer.current !== null) clearTimeout(openTimer.current)
    openTimer.current = setTimeout(() => {
      openTimer.current = null
      setIsOpen(true)
    }, PAGE_MENU_OPEN_DELAY_MS)
  }

  const renderPageItem = (page: AppNode, label: string) => (
    <DropdownMenuItem
      key={page.attributes.id}
      aria-current={page.attributes.id === activePage?.attributes.id ? "page" : undefined}
      onSelect={() => {
        dispatch({ type: "SET_ACTIVE_PAGE", payload: page.attributes.id })
        setIsOpen(false)
      }}
      className="justify-between"
    >
      {label}
      {page.attributes.id === activePage?.attributes.id && (
        <Check className="ml-2 size-4" aria-hidden="true" />
      )}
    </DropdownMenuItem>
  )

  const renderRoute = (route: PageRouteNode): ReactNode => {
    const children = [...route.children.values()]
    const label = `/${route.segment}`
    if (children.length === 0 && route.pages.length === 1) {
      return renderPageItem(route.pages[0], label)
    }

    return (
      <DropdownMenuSub key={route.path}>
        <DropdownMenuSubTrigger>{label}</DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          {route.pages.map((page) =>
            renderPageItem(page, page.attributes.title || route.path),
          )}
          {children.map(renderRoute)}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    )
  }

  return (
    <DropdownMenu
      open={isOpen}
      onOpenChange={setIsOpen}
    >
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex h-8 w-full min-w-0 items-center gap-2 bg-transparent text-left text-lg font-semibold sm:max-w-sm"
          aria-label={`Switch page: ${activePageTitle}`}
          aria-describedby={pageTitleHelpId}
          aria-keyshortcuts="F2"
          data-testid="page-switcher"
          onPointerDown={(event) => {
            event.preventDefault()
            event.currentTarget.focus()
          }}
          onClick={handleTriggerClick}
          onDoubleClick={startEditing}
          onKeyDown={(event) => {
            if (event.key !== "F2") return
            event.preventDefault()
            startEditing()
          }}
        >
          <span className="min-w-0 flex-1 truncate">{activePageTitle}</span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span id={pageTitleHelpId} className="sr-only">
            Double-click or press F2 to edit the page title.
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[var(--radix-dropdown-menu-trigger-width)]">
        {rootPages.map((page) => renderPageItem(page, page.attributes.title || page.attributes.id))}
        {routes.map(renderRoute)}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
