---
name: interview-preparation
description: Prepare the owner to present and defend SignalDesk in a Full-Stack Developer interview. Use when the user asks for interview questions, a walkthrough script, demo-video notes, or to practise explaining a decision.
---

# Interview preparation

The owner is a DevOps engineer presenting a full-stack take-home. Interviewers will test whether they understand every line, not only whether it runs. Be honest about gaps: it is better to name a limit than to bluff.

## Sources (read, do not guess)

`docs/interview-notes.md`, `docs/decisions.md`, `docs/architecture.md`, `CLAUDE.md`, and the code itself. Check that anything you quote still exists.

## What to produce, depending on the ask

- **Walkthrough script** (5 minutes, for the demo video): problem → search with "why it matched" → blocked sensitive discussion → generate in a tone → edit and save → review/dismiss → Overview → architecture in one slide. Say what is Demo data. Keep each step to one sentence of narration.
- **Practice questions**: ask one at a time, wait for the answer, then give feedback: what was right, what was missing, a stronger one-line answer. Mix topics: request lifecycle, validation, error handling, state management, security, testing, deployment, trade-offs.
- **"Why did you…" drills**: pick a decision from `docs/decisions.md` and ask for the alternative that was rejected and the cost of the choice.
- **Live-change drills**: "add a field", "add an endpoint", "make this test fail on purpose". Point to the exact files they would touch.
- **Weak spots**: list what is not done or not verified (see "Known limits" in `docs/interview-notes.md`) with an honest one-line answer for each.

## Rules

- Answers use the owner's own words and their DevOps strengths (CI, deploys, env vars, security) as the bridge to React and Express.
- Never invent results: if a number or a test outcome is cited, run it first.
- Keep the ethical stance explicit: no auto-send, a human reviews, sensitive topics blocked, no profiling.
