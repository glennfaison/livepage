import { z } from "zod"
import type { AppNode } from "@/client/features/types"

const appNodeTagSchema = z.string().min(1)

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
