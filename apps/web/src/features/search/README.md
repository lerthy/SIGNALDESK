# features/search/

The search box and the logic behind it.

| File                     | What it does                                                          |
| ------------------------ | --------------------------------------------------------------------- |
| `SearchBar.tsx`          | Text input, Demo or Bluesky switch, Search button, five example chips |
| `useDiscussionSearch.ts` | A custom hook: runs the API call and exposes `{state, search, clear}` |

## `SearchBar`

- Validates before sending: at least 2 characters, shown as an inline `role="alert"` message. The API checks again.
- Example chips fill the box and search immediately.
- The Demo or Bluesky switch is a radio group (`fieldset` and `legend`), so it works with a keyboard and screen readers.
- It is a controlled input: the text lives in `useState` and the input displays it.

## `useDiscussionSearch`

The state is a discriminated union, so the UI must handle every case:

```ts
{ status: 'idle' } | { status: 'loading' } | { status: 'error'; message } | { status: 'success'; query; results }
```

- Each search creates an `AbortController` and aborts the previous one. A slow old response can never overwrite a newer search.
- An aborted request is ignored, not shown as an error.
- The effect cleanup aborts any in-flight request when the component unmounts.
- Error text comes from `userMessage()`, so only safe messages reach the screen.
