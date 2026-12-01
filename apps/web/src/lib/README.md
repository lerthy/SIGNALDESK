# lib/, types/ and test/

## lib/

| File                | What it does                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| `api.ts`            | The **only** place that calls `fetch`. One private `request()` plus a typed function per endpoint |
| `format.ts`         | `formatDate`: medium English date via `Intl.DateTimeFormat`                                       |
| `recentSearches.ts` | Last five searches in `localStorage`. All storage access is in `try/catch`                        |

### `api.ts`

`request<T>(path, {method, body, signal})`:

1. Builds the URL from `VITE_API_BASE_URL` plus the path.
2. Network failure becomes `ApiError("Could not reach the SignalDesk API...")`. An aborted request is rethrown as is.
3. A reply that is not JSON becomes `ApiError("...API address may be misconfigured")`. This is what a wrong `VITE_API_BASE_URL` looks like.
4. A non-OK reply or `data === null` becomes `ApiError(error.message)`.
5. Otherwise it returns `data`.

Exported functions: `searchDiscussions`, `generateDraft`, `saveDraft`, `listDrafts`, `updateDraft`, `deleteDraft`, `getStats`. `userMessage(err, fallback)` shows an `ApiError` message and hides anything else.

## types/

Copies of the API shapes: `Discussion`, `Draft`, `DraftSuggestion`, `Stats`, `Tone`, `DraftStatus`, `AiProvider`, `SourceMode` and `DraftTarget`. Keep them in step with `apps/api/src/types/`.

## test/

| File         | What it does                                                                                        |
| ------------ | --------------------------------------------------------------------------------------------------- |
| `setup.ts`   | Vitest setup for jsdom and Testing Library                                                          |
| `mockApi.ts` | `mockApi(handler)` replaces `fetch`. Helpers: `ok(data)`, `fail(status, message)`, `jsonBody(init)` |

Tests answer in the same `{data, error}` envelope as the real API, so the client code under test is the real client code.
