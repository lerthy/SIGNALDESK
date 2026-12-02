# schemas/

Zod definitions for everything that crosses a trust boundary: HTTP input and AI output. Zod both validates at runtime and gives the TypeScript type (`z.infer`).

| File               | Exports                                                                                                    |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| `search.schema.ts` | `searchQuerySchema`: `query` 2-100 chars (trimmed), `source` `demo` or `bluesky`, default `demo`           |
| `draft.schema.ts`  | Tone, status, provider enums; request schemas; `modelDraftSchema`; the `NewDraft` and `DraftChanges` types |

## `draft.schema.ts` in detail

- `toneSchema`: `friendly`, `professional`, `empathetic`.
- `generateRequestSchema` and `createDraftSchema` are **unions**: `{discussionId (uuid)}` for a demo post, or `{content (1-2000 chars)}` for a live post.
- `modelDraftSchema` is what the model must return: `suggestedReply`, `approach`, `safetyWarning`. It is also converted to a JSON schema and sent to Groq. Every field is required (strict mode has no optional fields), so "no warning" is an empty string.
- `updateDraftSchema` needs `draftText` or `status`, or the request is rejected.
- `idParamSchema` checks `:id` is a UUID.

## Rule

If a value comes from outside the process (a client, a model, an env file), parse it here first.
