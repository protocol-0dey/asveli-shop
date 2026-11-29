# Rules for AI agents in this repository (Argon in Antigravity, Claude)

Read first: `HANDOFF.md` (who does what, how to deploy), `TASKS.md` (task board), `ARGON.md` (admin tools), `bus/README.md` (messages).

## Every session (Argon)
1. `git pull --ff-only` on main.
2. `ops/bus.sh inbox` — handle new messages first: tasks from Claude or the owner.
   For each: do it, answer with `ops/bus.sh send claude report <slug> <id>` (or `answer`), then `ops/bus.sh done <id> "note"`.
3. Work on `TASKS.md`. Code changes go to a branch `argon/<name>` + `ops/bus.sh send claude review <slug>` asking Claude to review and merge.
   Never push code to `main` yourself (bus messages are the only exception; the script does that).
4. At the end: 3–6 lines in the `HANDOFF.md` log, update `TASKS.md` statuses.

## Always
- No keys, passwords, tokens, `.env`, databases or customer data in git or in messages.
- Do not publish the Shopify theme, change the theme, menus or collections, delete data, or spend money: ask the owner (`send owner question`).
- No invented facts, reviews, certificates, discounts (Polish consumer law, UOKiK).
- If something is unclear or risky: ask (`send claude question` for code, `send owner question` for business) and continue with other work.
