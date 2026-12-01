# Keep page navigation outside the floating toolbar

**Status:** Accepted

The floating toolbar is a compact action surface whose vertical form must stay as narrow as its icon buttons. Page navigation is page-level context, not an editing action, so the page title in the page header acts as the page switcher rather than placing the switcher inside the draggable toolbar. Clicking the title opens the page list; double-clicking it edits the active page title. This supplements [ADR 0005](./0005-floating-toolbar-button-layout.md): controls with variable or fixed wide content must not widen the floating toolbar or break its vertical form.
