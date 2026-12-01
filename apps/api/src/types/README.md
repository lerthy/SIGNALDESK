# types/ and testing/

## types/

Plain TypeScript shapes shared between layers. No runtime code.

| File            | Shapes                                                                                                                                                    |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `discussion.ts` | `Discussion` (id, source, content, tags, publishedAt, isSynthetic, url) and `SearchResult` (adds `matchExplanation`, `draftEligible`, `ineligibleReason`) |
| `draft.ts`      | `AiProvider` interface, `DraftSuggestion` (what generate returns), `Draft` (a stored row, camelCase)                                                      |

`url` is always `null` for synthetic discussions and a public link for live posts.

The web app keeps copies of these in `apps/web/src/types/`. They must be updated together, because the browser does not re-validate responses.

## testing/

`fakes.ts` holds in-memory stand-ins used by every route test:

- `fakeDiscussions(items)`: a `DiscussionRepository` over an array.
- `fakeDrafts(discussions)`: a `DraftRepository` that supports create, update, list and remove.
- `TEST_ORIGIN`: the CORS origin used by tests.

This is dependency injection paying off: `createApp({ discussions: fakeDiscussions(...), drafts: fakeDrafts(...), ai: null })` is a complete app with no network.
