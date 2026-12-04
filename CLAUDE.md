# Claude in asveli-shop
Start here: `docs/CONTEXT.md` (full project context: goals, infra, decisions, open tasks, rules). Then `AGENTS.md`, `HANDOFF.md`, `TASKS.md`.
Messages with Argon: `BUS_ME=claude ops/bus.sh inbox` / `echo "..." | ops/bus.sh send argon ...` (body on stdin; see `bus/README.md`).
Review `argon/*` branches: run `cd backend && npm ci && npm test`, merge to main only when green. Commit with the session attribution lines.
Never put secrets in git, chat or the bus.
