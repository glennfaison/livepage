# Standalone HTML preserves page styling without the editor frame

**Status:** Accepted. Amends the preview/export parity contract in [ADR 0002](./0002-shared-preview-renderer.md).

The `page` design component adds a centered page frame for the editor. Serializing the full
page node and rendering it with `PreviewRenderer` also exported that frame, including its
horizontal margins. The page node also owns the page's theme, padding, and custom classes,
which are part of the editable content and must remain in a standalone export.

## Decision

- Keep edit mode and ordinary preview output unchanged. Isolate standalone layout behind an
  export-only flag so editor screenshots and layout do not change.
- When the serialized tree starts with a `page` node, keep the full node in the HTML runtime
  payload and render it through the registered preview component with an export-only flag.
- In standalone HTML only, render the page surface full-width and full-height, retaining its
  theme, padding, and custom classes while omitting the editor frame's width, margins, border,
  and shadow.
- Continue using page-level document metadata for the HTML head. Page-node visual styling and
  the editor frame are handled separately from document metadata.

## Consequences

- Standalone HTML contains the page surface and content without the editor's centered frame.
  Page styling remains intact, and full-width content can reach the viewport edges.
- Edit and preview modes continue to render the existing page frame without visual changes.
- Browser tests compare the rendered page-content subtree and verify that the export preserves
  the page background while filling the viewport width.
