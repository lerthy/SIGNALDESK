---
name: explain-code
description: Explain a file, function or feature of SignalDesk to a DevOps engineer who is new to React and Express. Use when the user asks "explain this", "how does this work", "walk me through", or "what happens when I click X".
---

# Explain code

The reader knows servers, networks, CI and Postgres well. They are new to React and Express. Use those strengths: compare to things they already know (a reverse proxy, a pipeline, a config file) instead of to other frameworks.

## How to answer

1. **Read first.** Open the file and the code it calls. Never explain from memory or from the file name.
2. **Start with the one-sentence job** of the code: what goes in, what comes out.
3. **Trace the request lifecycle** when the code is part of a flow. Use the real path through this repo:
   browser event → component → `lib/api.ts` `request()` → Express route → Zod schema → service → repository → Supabase → `{data, error}` envelope → state update → render.
   Name the actual files and functions at each step, with `path:line`.
4. **Explain each new concept once**, the first time it appears (a hook, a state machine, middleware, dependency injection), in one or two plain sentences.
5. **Say why** a choice was made, not only what it does. Point to `docs/decisions.md` when a decision is recorded there.
6. **Show the failure path.** What happens on a bad input, a network error, a timeout? Most bugs live there.
7. **End with how to see it yourself**: a command to run, a test to read, or a line to break and watch.

## Style

- Short sentences, everyday words. No filler.
- At most one small code excerpt per point. Link the file instead of pasting it.
- Do not edit code while explaining unless asked.
- If something is unclear or unverified, say so rather than guessing.
