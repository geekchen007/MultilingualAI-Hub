# Search Keyword Shortcuts Implementation Plan

**Goal:** Add six localized, clickable search shortcuts below the main research-library search box.

**Files:** Modify `app.mjs`, `observatory.css`, and `i18n.mjs`; add a focused source test under `tests/`.

1. Add a failing test that requires localized keyword labels and the keyword row between the main search box and filters.
2. Add keyword label messages, render the keyword buttons, and handle clicks through the existing search input event path.
3. Style the row for the existing light and dark themes with wrapping at narrow widths.
4. Run the focused and full automated test suites, then verify keyword filtering and mobile layout in a browser.
