# Search Keyword Shortcuts Design

## Intent

Give visitors a fast way to start a search from the main research-library search box without inventing a separate discovery surface.

## Scope

- Show six clickable keywords directly below the result-area search box: 多语言、LLM、ASR、翻译、语音、全双工.
- Clicking a keyword fills both visible search inputs and immediately filters the current view.
- Localize the keyword labels in English without changing the search terms they submit.
- Keep the existing top global search, filters, data, and backend unchanged.

## Behavior

- The keyword row is always visible below the main search box.
- Entries use the same button behavior across research views.
- Search terms remain plain text; this adds no keyword administration or indexing.

## Verification

- The English dictionary contains translations for every new label.
- The rendered page exposes six keyword buttons and keeps them below the main search box.
- A browser check confirms a keyword click fills the search input and filters the results.
- Existing automated tests remain green, and desktop and mobile layouts do not overflow.
