import { parseComponentTemplateDefinition } from "../schema"
import { describeComponentTemplateDisplayCatalog, getComponentTemplateById } from "../registry"
import { calloutComponentTemplate } from "./callout-component"

describe("callout component template", () => {
  it("parses as a valid ComponentTemplateDefinition", () => {
    const parsed = parseComponentTemplateDefinition(calloutComponentTemplate)
    expect(parsed.id).toBe("callout-component")
    expect(parsed.metadata.name).toBe("Callout")
    expect(parsed.metadata.tags).toContain("callout")
    expect(parsed.content.root.tag).toBe("callout")
  })

  it("carries its text as a string child, because the callout component ignores element children", () => {
    const { children } = parseComponentTemplateDefinition(calloutComponentTemplate).content.root
    expect(children.length).toBeGreaterThan(0)
    expect(children.every((child) => typeof child === "string")).toBe(true)
  })

  it("is registered and appears in the catalog", () => {
    expect(getComponentTemplateById("callout-component")).toBeDefined()
    expect(describeComponentTemplateDisplayCatalog().some((template) => template.id === "callout-component")).toBe(true)
  })
})
