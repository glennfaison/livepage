import { z } from "zod"
import { componentMetadataByTag } from "@/client/features/design-components/registry-store"
import type { AppNode } from "@/client/features/types"

const appNodeTagSchema = z.string().refine(
  (tag) => {
    if (!Object.prototype.hasOwnProperty.call(componentMetadataByTag, tag)) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- defer registry bootstrap until validation
      require("@/client/features/design-components/registry")
    }
    return Object.prototype.hasOwnProperty.call(componentMetadataByTag, tag)
  },
  { message: "Invalid component tag" },
)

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
