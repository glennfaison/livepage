# Component templates have one home

**Status:** Accepted. Amends [ADR 0019](./0019-component-template-model.md) (shared helpers, registry loading, and `root` shape) and completes the folder split in [ADR 0019](./0019-page-templates-and-component-templates.md).

Component templates ended up in two places. `client/features/templates/` held the code the editor actually used: five definitions, a lazily validated registry, the apply action, and the settings and preview consumers. `client/features/component-templates/` held a separate placeholder: one definition, an eagerly validated registry, and a `root` that was an array. The two exported the same names (`getComponentTemplateById`, `ComponentTemplateDefinition`, and so on) with different shapes, and the bare word "templates" in a folder name is the ambiguity ADR 0019 set out to remove.

## Decision

- **Two template features only.** `client/features/templates/` is removed. Whole-page starting points live in `client/features/page-templates/` and single-component templates live in `client/features/component-templates/`.
- **One registry: the lazy one.** `getComponentTemplateRegistry()` validates definitions on first access. It replaces the eager `componentTemplateRegistry` constant. Validating at import time hits a circular import (`schema` → `serializers/schema` → design-components barrel → editor controls → registry), which is why definitions are plain `as const satisfies ComponentTemplateDefinition` objects and are never validated at module load.
- **`content.root` is a single `AppNode`,** validated with `appNodeSchema`, as ADR 0019 (model) already says. The placeholder's array root was drift, and every consumer reads `root.tag`.
- **File names mirror `page-templates/`:** `schema.ts`, `registry.ts`, `actions.ts`, `definitions/`. The `node()` / `text()` helpers move to `helpers.ts` here because only component templates use them.
- **Entry point.** `index.ts` exposes the schema, registry, actions, and helpers. Code inside `design-components/` imports `registry` and `actions` directly instead, because the barrel would reintroduce the cycle above.
- The `callout-component` placeholder is registered alongside the first batch (call to action, hero, features, stats, testimonial). `callout` is a text-leaf component that renders only string children, so the placeholder's nested heading and paragraph (never rendered, because nothing reached it before) became a single text child on the root.

## Consequences

- One definition type and one registry for component templates, so the ADR 0019 public API (`getComponentTemplateById`, `describeComponentTemplateCatalog`, `ComponentTemplateSummary`) and the editor's display API (`describeComponentTemplateDisplayCatalog`, `getComponentTemplatesAllowedIn`) sit side by side.
- The Component templates tab now lists Callout wherever its root tag is allowed.
- The quality test (`__tests__/unit/component-templates/template-quality.test.ts`) now covers every registered component template, including thumbnail existence.
