# PageViewport owns editor framing

**Status:** Accepted. Builds on [ADR 0022](./0022-standalone-html-preserves-page-styling.md).

The page design component previously combined the editable page surface with the editor's
centered margins and device-preview frame. The route also selected between the canvas and
device-preview iframe while carrying separate framing markup. This coupled page content,
editor controls, and viewport layout.

## Decision

- `PageViewport` owns editor-only framing, including the responsive canvas margins and the
  device-preview dimensions, orientation, border, and width label. The default canvas fills
  the remaining editor height rather than imposing a fixed page minimum.
- The page builder route selects the viewport's contents: the editable canvas with its
  controls, or the preview iframe. Both render directly inside `PageViewport` and fill its
  content surface.
- The page design component renders the full-width page surface and retains page-level
  theme, padding, custom classes, border, and shadow.
- Standalone HTML does not render `PageViewport` or editor controls. It renders the complete
  styled page surface without editor framing, as established in ADR 0022.
- Moving viewport ownership must not change edit- or preview-mode screenshots.

## Consequences

- Device sizing and orientation are handled at one editor boundary, independent of page
  content and its export representation.
- An empty page fits the available editor viewport without creating document-level vertical
  scrolling.
- Canvas controls remain inside the viewport in edit mode, while preview content fills the
  same viewport through its iframe.
- Browser tests verify that canvas and iframe dimensions fit the viewport and that standalone
  HTML contains no editor viewport.
