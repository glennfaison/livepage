import { text } from "@/client/features/component-templates/helpers"
import type { ComponentTemplateDefinition } from "@/client/features/component-templates/schema"

export const calloutComponentTemplate = {
  schema: "livepage-component-template",
  version: 1,
  id: "callout-component",
  metadata: {
    name: "Callout",
    description: "A highlighted callout box for drawing attention to important information.",
    category: "Content",
    tags: ["callout", "highlight", "notice"],
    thumbnail: "/component-template-thumbnails/callout-component.svg",
  },
  content: {
    // `callout` is a text-leaf component: it renders only string children, so the
    // text goes directly on the root rather than in nested header/paragraph nodes.
    root: text("callout", "callout-root", "Important notice: this callout can be placed inside any container on the page.", {
      tone: "info",
    }),
  },
} as const satisfies ComponentTemplateDefinition
