# features/overview/

The landing page.

| File                    | What it does                                                     |
| ----------------------- | ---------------------------------------------------------------- |
| `OverviewView.tsx`      | Loads `GET /api/stats` and shows a summary plus recent searches  |
| `OverviewView.test.tsx` | Stats and provider text, recent searches, empty state, API error |

## What it shows

- Mode: "Demo data: synthetic discussions".
- Reply suggestions: "AI-generated with Groq", or "Template fallback (no AI key configured)", based on `aiProvider` from the API.
- Counts: discussions available, saved drafts, awaiting review, reviewed, dismissed.
- Recent searches: up to five, read from `localStorage` (this browser only). Clicking one calls `onSearch`, which `App` turns into a search on the Discussions page.

## Pattern

The same loading, error and ready union as the other pages, with an `AbortController` so leaving the page cancels the request.
