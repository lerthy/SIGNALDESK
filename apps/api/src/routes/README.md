# routes/

The HTTP layer. A route parses input, calls a service or repository, and replies. It holds no business rules.

| File             | Mounted at         | Notes                                                                     |
| ---------------- | ------------------ | ------------------------------------------------------------------------- |
| `health.ts`      | `/api/health`      | `{status:"ok"}`. Used by Render and UptimeRobot                           |
| `discussions.ts` | `/api/discussions` | `GET /` search. `source=bluesky` returns 503 when no live provider is set |
| `drafts.ts`      | `/api/drafts`      | `POST /generate`, `GET /`, `POST /`, `PATCH /:id`, `DELETE /:id`          |
| `stats.ts`       | `/api/stats`       | Discussion count, drafts per status, which AI provider is active          |

Each file exports a router (or a function that returns one) and receives its dependencies as arguments. `app.ts` does the wiring.

## The shape of a handler

```ts
router.post('/generate', limiter, async (req, res) => {
  const body = generateRequestSchema.parse(req.body); // 400 if invalid
  res.json({ data: await generateDraft(ai, await loadSource(body), body.tone), error: null });
});
```

Errors are thrown, not returned. Express 5 passes them from `async` handlers to `middleware/errors.ts`.

## Details worth knowing

- `drafts.ts` `loadSource` accepts `{discussionId}` (looked up, 404 if missing) or `{content}` (a live post, used only for the safety check).
- `POST /api/drafts` calls `assertDraftEligible` again, so the gate cannot be bypassed by skipping generate.
- `PATCH` resets `status` to `draft` when the text changes and no status is sent.
- `DELETE` and `PATCH` return 404 if the id does not exist.

Tests (`*.test.ts`) use Supertest against `createApp` with the fakes from `../testing/fakes.ts`.
