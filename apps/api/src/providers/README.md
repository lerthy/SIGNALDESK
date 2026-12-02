# providers/

Adapters to outside services. Each one hides a vendor behind a small interface, so the rest of the code never imports `groq-sdk` or calls Bluesky directly.

```
providers/
├── ai/
│   ├── groq.provider.ts      real AI replies via Groq
│   ├── prompt.ts             system prompt, tone wording, data fence
│   └── template.provider.ts  deterministic fallback
└── bluesky/
    └── bluesky.provider.ts   live public post search
```

## `ai/`

The interface is `AiProvider.generate({content, tone}) -> ModelDraft` (in `../types/draft.ts`).

- **`groq.provider.ts`**: temperature 0.4, 15 s timeout, no SDK retries (the service already falls back). It sends `modelDraftSchema` as a strict JSON schema, then `parseModelDraft` rejects empty, non-JSON or wrong-shape output.
- **`prompt.ts`**: the rules the model must follow (general education only, no personal advice, no product claims, no sales language). `buildUserPrompt` wraps the post in `<<<DISCUSSION ... DISCUSSION>>>` and strips those markers from the post first, so it cannot close the block early.
- **`template.provider.ts`**: one fixed paragraph per tone, with the topic taken from the tags. Always labelled "Template draft, not AI-generated".

The service decides which one runs. Providers never run the safety gate themselves.

## `bluesky/`

`createBlueskyProvider({identifier, appPassword}, fetchFn)` returns `LiveSearch.search(query)`.

1. Logs in with an **app password** (the public endpoint returns 403) and caches the access token in memory.
2. Calls `app.bsky.feed.searchPosts` (25 results, latest first, 8 s timeout).
3. If the token has expired (HTTP 400 or 401) it logs in once more and retries.
4. Maps each post to a `Discussion`, keeping only text, date, hashtags and a public `bsky.app` link. **Author names and avatars are dropped on purpose.**
5. On any failure it throws `HttpError(502)` with a generic message that contains no credentials.

`fetchFn` is injectable, which is how the tests run without a network.

## Adding a provider

Implement the interface, build it in `server.ts`, pass it to `createApp`, and add a test with a fake. Do not call a vendor from a route.
