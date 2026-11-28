---
name: readable-code-review
description: Review a SignalDesk change (uncommitted diff, branch or PR) and report findings in plain English, grouped by severity, with a concrete failing case for each. Use before the owner commits or opens a PR.
---

# Readable code review

Review like the person who gets paged when this breaks. Order of importance: correct, safe, tested, simple.

## Steps

1. **Pick the target**: what the user names, otherwise the uncommitted changes (`git diff`, `git diff --staged`), otherwise the last commit.
2. **Read the diff, then the code around it**: callers of every changed function, the tests, and the docs that describe it. Trace the real data flow.
3. **Check the project's hard rules** (see `CLAUDE.md`). Any breach is a *Must fix*:
   - anything that sends, posts or publishes automatically
   - the sensitivity gate skipped or weakened on a path that creates a draft
   - scores, rankings or stored personal data
   - live posts written to the database, or demo data shown as live
   - a secret in code, logs, a `VITE_*` variable or an error message
4. **Look for**: wrong results on edge cases (empty, curly apostrophes, last item), unvalidated input at the API edge, errors swallowed, stale state in React (races, unmounted updates), a changed signature with an unchecked caller, missing tests for risky logic.
5. **Run the checks** that apply: `npm run lint`, `npx prettier --check .`, `npm test`, `npm run build`. Report what you ran and what you did not.

## Every finding needs

- **What this is**: one sentence on what the code does.
- **Problem**: a concrete input or situation and the wrong result. No concrete case, no finding.
- **Fix**: the smallest change, with `path:line`.
- **If we skip it**: the real consequence.

## Output

Groups: **Must fix**, **Should fix**, **Nice to have**. Number findings across groups so the user can say "fix 2 and 4". Finish with `Verdict:` (Ship, or which numbers to fix first) and `Not checked:`.

Simple English. Explain a technical term the first time. No style taste and no vague "consider". This skill lists findings and changes no code.
