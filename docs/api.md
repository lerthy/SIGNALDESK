# API reference

Base URL: `http://localhost:3001` locally, the Render URL in production. All routes are under `/api`.

Every response is `{ "data": ..., "error": null }` on success or `{ "data": null, "error": { "message": "..." } }` on failure.

| Status | Meaning                                       |
| ------ | --------------------------------------------- |
| 400    | Invalid input (Zod message) or malformed JSON |
| 404    | Unknown route, discussion or draft            |
| 413    | Body over 50 kb                               |
| 422    | Discussion is sensitive and cannot be drafted |
| 429    | Rate limit hit                                |
| 503    | Source not available (`bluesky`)              |
| 500    | Unexpected error, generic message only        |

Rate limits per client IP per minute: 120 on all `/api`, 30 on `/api/drafts`, 10 on `/api/drafts/generate`.

There is **no endpoint that sends or posts anything**.

## `GET /api/health`

`200` → `{ "data": { "status": "ok" } }`

## `GET /api/discussions?query=term life&source=demo`

| Param    | Rules                                                                                                         |
| -------- | ------------------------------------------------------------------------------------------------------------- |
| `query`  | Required, 2–100 characters. Terms split on spaces or commas; a leading `#` is ignored. Every term must match. |
| `source` | `demo` (default) or `bluesky`. Bluesky returns 503 when no login is configured and 502 if Bluesky fails.      |

`200` → array, newest first:

```json
{
  "id": "00000000-0000-4000-8000-000000000001",
  "source": "demo",
  "content": "…",
  "tags": ["term-life"],
  "publishedAt": "2026-…",
  "isSynthetic": true,
  "url": null,
  "matchExplanation": "Keyword match: the text mentions \"term\".",
  "draftEligible": true,
  "ineligibleReason": null
}
```

## `POST /api/drafts/generate`

Body: `{ "discussionId": "<uuid>", "tone": "friendly" | "professional" | "empathetic" }`

For a **live post** (never stored) send `{ "content": "<post text>", "tone": "…" }` instead of `discussionId`.

`200` → `{ "suggestedReply": "…", "approach": "…", "aiProvider": "groq" | "template", "safetyWarning": string | null }`

`404` unknown discussion. `422` sensitive discussion. Nothing is stored by this call.

## `GET /api/drafts`

`200` → drafts, each `{ id, discussionId, draftText, tone, status, aiProvider, createdAt, updatedAt, discussion: { source, content } | null }`.

## `POST /api/drafts`

Body: `{ "discussionId": "<uuid>", "draftText": "1–2000 chars", "tone": "…", "aiProvider": "groq" | "template" }`

For a live post send `content` (the post text) instead of `discussionId`. The text is used only to run the safety check again and is never saved; the draft is stored with `discussionId: null`.

`201` → the saved draft (status `draft`). `404` unknown discussion. `422` sensitive discussion (checked again here).

## `PATCH /api/drafts/:id`

Body: `draftText` and/or `status` (`draft | reviewed | dismissed`), at least one.

Changing `draftText` without a `status` resets the status to `draft`, because new wording has not been reviewed.

`200` → the updated draft. `404` unknown id.

## `DELETE /api/drafts/:id`

`200` → `{ "id": "<uuid>" }`. `404` unknown id.

## `GET /api/stats`

`200` → `{ "discussions": 18, "drafts": { "draft": 0, "reviewed": 0, "dismissed": 0 }, "aiProvider": "groq" | "template" }`

## Try it

Import [`postman/SignalDesk.postman_collection.json`](postman/SignalDesk.postman_collection.json). It has 21 requests with 41 assertions and passes under Newman:

```bash
npx newman run docs/postman/SignalDesk.postman_collection.json --env-var baseUrl=http://localhost:3001
```
