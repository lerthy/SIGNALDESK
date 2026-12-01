# apps/web: the frontend

React 19 + TypeScript, built by Vite, styled with Tailwind v4, icons from Lucide. Deployed to Netlify as static files.

## Run it

```bash
npm run dev:web                      # from the repo root: Vite on :5173
npm test -w @signaldesk/web
npm run build -w @signaldesk/web     # output in dist/
```

The app calls the API at `VITE_API_BASE_URL`. Leave it empty in tests. In production it is the Render URL, set in the Netlify dashboard. `VITE_*` values are baked into the public JavaScript, so never put a secret in one.

## Layout

```
index.html         one div#root, Google Fonts, dark colour-scheme
vite.config.ts     React + Tailwind plugins, Vitest with jsdom
src/
├── main.tsx       mounts <App /> in StrictMode
├── index.css      Tailwind import and the design tokens (@theme)
├── app/           App (view switching) and AboutView
├── components/    Sidebar, StateMessage, CopyButton
├── features/      search, discussions, drafts, overview
├── lib/           api client, date format, recent searches
├── types/         copies of the API shapes
└── test/          Vitest setup and a fetch mock
```

## How the app works in one minute

1. `App` holds the current view in state. There is no router.
2. A view calls a function in `lib/api.ts`, which calls the Express API and returns typed data.
3. The view keeps the result in `useState`, with an explicit loading, error or success state.
4. Components render that state. User actions call the API again.

Start with [docs/code-guide.md](../../docs/code-guide.md) section 9 for the patterns used.
