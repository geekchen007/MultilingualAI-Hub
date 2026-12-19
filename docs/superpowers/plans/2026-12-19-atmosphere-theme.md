# Atmosphere Theme Implementation Plan

1. Add `atmosphere.css`, link it after `observatory.css`, and whitelist it in the server.
2. Add theme state/toggle, canvas atmosphere, orbit instrument, top-five daily signals, and live connection status in `app.mjs`.
3. Add static canvas and light default to `index.html`.
4. Run syntax checks and the full test suite.
5. Capture light desktop, dark desktop, and light mobile screenshots; correct overflow, contrast, and animation issues.
