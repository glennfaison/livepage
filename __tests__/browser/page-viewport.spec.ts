import { expect, test } from "@playwright/test"

test("an empty page fits the editor viewport without vertical document scrolling", async ({ page }) => {
  await page.goto("/try?mode=edit")
  const viewport = page.locator("#page-preview-viewport")
  await expect(viewport.getByRole("button", { name: "Add Row" })).toBeVisible()

  const expectNoVerticalDocumentScroll = async () => {
    const { documentHeight, viewportHeight } = await page.evaluate(() => ({
      documentHeight: document.documentElement.scrollHeight,
      viewportHeight: document.documentElement.clientHeight,
    }))
    expect(documentHeight).toBeLessThanOrEqual(viewportHeight)
    const viewportBounds = await viewport.boundingBox()
    expect(viewportBounds).not.toBeNull()
    expect(viewportBounds!.y + viewportBounds!.height).toBeCloseTo(viewportHeight, 0)
  }

  await expectNoVerticalDocumentScroll()

  await page.getByRole("button", { name: "Switch to preview mode" }).click()
  await expectNoVerticalDocumentScroll()

  await page.setViewportSize({ width: 390, height: 844 })
  await expectNoVerticalDocumentScroll()

  await page.getByRole("button", { name: "Switch to edit mode" }).click()
  await expectNoVerticalDocumentScroll()
})

test("canvas and device preview content fill the editor-provided viewport", async ({ page }) => {
  await page.goto("/try?page-template=farm-logistics-landing-page&mode=edit")

  const viewport = page.locator("#page-preview-viewport")
  const surface = viewport.locator("[data-page-viewport-surface]")
  const canvas = surface.locator(":scope > section")

  await expect(viewport).toBeVisible()
  await expect(viewport.getByRole("button", { name: "Add Row" })).toBeVisible()

  const canvasViewportBox = await surface.boundingBox()
  const canvasBox = await canvas.boundingBox()
  expect(canvasBox?.x).toBeCloseTo(canvasViewportBox?.x ?? -1, 0)
  expect(canvasBox?.width).toBeCloseTo(canvasViewportBox?.width ?? -1, 0)

  const documentScrollHeight = await page.evaluate(() => document.documentElement.scrollHeight)
  const documentViewportHeight = await page.evaluate(() => document.documentElement.clientHeight)
  expect(documentScrollHeight).toBeGreaterThan(documentViewportHeight)

  await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight)
  })
  await expect(viewport.getByRole("button", { name: "Add Row" })).toBeInViewport()

  await page.setViewportSize({ width: 1024, height: 768 })
  const resizedViewportBox = await surface.boundingBox()
  const resizedCanvasBox = await canvas.boundingBox()
  expect(resizedCanvasBox?.width).toBeCloseTo(resizedViewportBox?.width ?? -1, 0)

  await page.evaluate(() => window.scrollTo(0, 0))
  await page.getByRole("button", { name: "Switch to preview mode" }).click()
  await page.getByRole("combobox", { name: "Preview device size" }).click()
  await page.getByRole("option", { name: "Mobile (375px)" }).click()

  const frame = page.locator("#page-preview-frame")
  await page.frameLocator("#page-preview-frame").locator("#farm-shell").waitFor()
  await expect(viewport.getByText("375px", { exact: true })).toBeVisible()

  const deviceViewportBox = await surface.boundingBox()
  const portraitFrameBox = await frame.boundingBox()
  expect(portraitFrameBox?.width).toBeCloseTo((deviceViewportBox?.width ?? 2) - 2, 0)
  expect(portraitFrameBox?.height).toBeCloseTo((deviceViewportBox?.height ?? 2) - 2, 0)

  await page.getByRole("button", { name: "Switch to landscape orientation" }).click()
  await page.frameLocator("#page-preview-frame").locator("#farm-shell").waitFor()

  const landscapeViewportBox = await surface.boundingBox()
  expect(landscapeViewportBox?.width).toBeGreaterThan(landscapeViewportBox?.height ?? 0)
})
