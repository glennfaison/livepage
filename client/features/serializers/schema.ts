import { z } from "zod"
import { componentMetadataByTag } from "@/client/features/design-components/registry-store"
import type { AppNode } from "@/client/features/types"

// Live lookup against the registry-store. The store is populated when
// `design-components/registry` is imported (app bootstrap or tests that need
// the catalog). Using a live check avoids freezing an empty Set when this
// module is evaluated before the registry side-effect runs, and avoids an
// import cycle with the full registry (definitions → editor-controls → app-state).
const appNodeTagSchema = z.string().refine((tag) => tag in componentMetadataByTag, {
  message: "Invalid component tag",
})

export const appNodeSchema: z.ZodType<AppNode> = z.lazy(() =>
  z
    .object({
      tag: appNodeTagSchema,
      attributes: z.record(z.string(), z.string()),
      children: z.array(z.union([appNodeSchema, z.string()])),
    })
    .strict(),
)

export const appNodeTreeSchema = z.array(appNodeSchema)
