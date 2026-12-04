import { render } from "@testing-library/react"
import React from "react"
import { PageViewport } from "@/client/features/page-builder"

describe("PageViewport", () => {
  it("provides a responsive canvas surface for its children", () => {
    const { container, getByTestId } = render(
      <PageViewport>
        <div data-testid="canvas-content">Canvas content</div>
      </PageViewport>
    )

    const viewport = container.querySelector("#page-preview-viewport")
    const surface = viewport?.querySelector("[data-page-viewport-surface]")

    expect(viewport?.className).toContain("bg-muted")
    expect(surface?.className).toContain("w-full")
    expect(surface?.className).toContain("md:w-[90%]")
    expect(surface?.className).toContain("mx-auto")
    expect(surface?.className).toContain("mt-8")
    expect(getByTestId("canvas-content").parentElement).toBe(surface)
  })

  it("applies editor-provided device dimensions and keeps its label inside the frame", () => {
    const { container, getByText } = render(
      <PageViewport
        dimensions={{
          width: 375,
          height: 720,
          maxWidth: "100%",
          aspectRatio: "375 / 812",
        }}
        deviceLabel="375px"
      >
        <iframe title="mobile preview" className="w-full h-full border-0" />
      </PageViewport>
    )

    const surface = container.querySelector("[data-page-viewport-surface]") as HTMLDivElement
    const iframe = container.querySelector("iframe")

    expect(surface.style.width).toBe("375px")
    expect(surface.style.height).toBe("720px")
    expect(surface.style.maxWidth).toBe("100%")
    expect(surface.style.aspectRatio).toBe("375 / 812")
    expect(surface.className).toContain("overflow-hidden")
    expect(iframe?.className).toContain("w-full")
    expect(getByText("375px").parentElement).toBe(surface)
  })
})
