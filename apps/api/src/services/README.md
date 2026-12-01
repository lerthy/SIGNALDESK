# services/

The business rules. Services take plain data and return plain data. They do not know about Express and do not talk to the database.

| File               | Exports                                | Job                                                                    |
| ------------------ | -------------------------------------- | ---------------------------------------------------------------------- |
| `search.ts`        | `parseQueryTerms`, `searchDiscussions` | Keyword matching, the "why it matched" sentence, newest-first ordering |
| `sensitivity.ts`   | `checkDraftEligibility`                | The safety gate: five regex categories                                 |
| `draft.service.ts` | `assertDraftEligible`, `generateDraft` | Runs the gate, then Groq, falling back to a labelled template          |

## Search rules

1. Lowercase, split on spaces and commas, drop a leading `#`, ignore terms shorter than 2 characters.
2. **Every** term must appear in the text or the tags. Otherwise "term life" would match any post about life.
3. The explanation is built from what matched: `Keyword match: the text mentions "term" and its tags include "life".`
4. Sort by `publishedAt`, newest first. Nothing about the author is used.

## The safety gate

`checkDraftEligibility(text)` tests five categories: bereavement, pregnancy, health, financial distress, family circumstances. A match returns `{eligible:false, reason}` and the reason names the categories.

- It over-blocks on purpose and misses paraphrases. That is a documented `shortcut:`.
- **Never weaken a pattern to make a test pass.**
- It is enforced by `generateDraft` and again by `POST /api/drafts`, through `assertDraftEligible`.

## The draft flow (`generateDraft`)

```
assertDraftEligible  ->  422 if sensitive (no provider is ever called)
ai is null           ->  template reply
ai.generate()        ->  Groq reply (aiProvider "groq")
ai.generate() throws ->  template reply + "provider was unavailable" warning
```

Failures log the message only, never the discussion text.

## Tests

`sensitivity.test.ts`, `search.test.ts` and `draft.service.test.ts` sit next to the code. Services are pure enough to test without Express.
