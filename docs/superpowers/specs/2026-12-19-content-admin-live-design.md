# Archive-backed Live Content Design

## Decision

The user rejected a separate CRUD editor as too heavy. Multilingual Foresight System keeps one canonical archive instead:

- `GET /archive` exposes `data/content.json` as the single content archive.
- The archive file is the source of truth and remains editable by scripts, Git, or any external backend.
- `ContentStore` hashes the file bytes to produce a revision independent of `generatedAt`.
- The server broadcasts changed revisions through `/api/events`.
- Open public pages refresh immediately through `EventSource`; the 30-second poll remains a fallback.

## Behavior

- Replacing the archive through any tool updates every open frontend without building or restarting.
- A replacement that keeps the old `generatedAt` is still detected because revision is content-based.
- The frontend displays a direct “内容归档” link pointing to `/archive`.
- No admin HTML, editor bundle, write API, login, database, or schema migration is added.
- Existing personal library state, sync, search, i18n, and technical maps are unchanged.

## Boundaries

- Archive writes are performed by the user's chosen tool and should use atomic replacement where possible.
- A temporary invalid JSON write is ignored by the watcher until the next valid snapshot.
- This feature is local-only; exposing the server beyond loopback would require authentication before offering write paths.
