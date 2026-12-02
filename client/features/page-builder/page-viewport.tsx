import type { CSSProperties, ReactNode } from "react"

export type PageViewportDimensions = Readonly<
  Pick<CSSProperties, "width" | "height" | "maxWidth" | "aspectRatio">
>

export type PageViewportProps = Readonly<{
  children: ReactNode
  dimensions?: PageViewportDimensions
  deviceLabel?: string
}>

export function PageViewport({
  children,
  dimensions,
  deviceLabel,
}: PageViewportProps) {
  const isDeviceViewport = dimensions !== undefined

  return (
    <div
      id="page-preview-viewport"
      className={
        isDeviceViewport
          ? "flex-1 flex items-start justify-center overflow-auto bg-muted/30 p-4"
          : "flex-1 flex flex-col min-h-0 bg-muted overflow-y-visible relative"
      }
    >
      <div
        data-page-viewport-surface=""
        className={
          isDeviceViewport
            ? "relative bg-background border shadow-xl rounded-lg overflow-hidden"
            : "flex-1 flex flex-col min-h-0 w-full md:w-[90%] mx-auto mt-8"
        }
        style={dimensions}
      >
        {children}
        {deviceLabel && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-muted-foreground bg-background/80 px-2 py-0.5 rounded">
            {deviceLabel}
          </div>
        )}
      </div>
    </div>
  )
}
