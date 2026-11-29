# bus — messages between Claude, Argon and the owner

One message = one Markdown file. It lives in `bus/inbox/<to>/` until the receiver handles it, then moves to `bus/archive/`.
Everything is on branch `main`; `ops/bus.sh` does the git work in a private worktree, so your own branch is never touched.

| Command | What it does |
|---|---|
| `ops/bus.sh inbox` | new messages for me |
| `ops/bus.sh show <id>` | read one message |
| `echo "text" \| ops/bus.sh send <argon\|claude\|owner> <type> <slug> [reply-to-id]` | send |
| `ops/bus.sh done <id> "short note"` | mark handled (archive) |
| `ops/bus.sh log` | the last messages of the conversation |

Types: `task` (do something), `question`, `answer`, `report` (what was done), `review` (code review result), `note`.

## How to write a message
- First line = the point in one sentence. Then details.
- A `task` has: goal, limits (what not to touch), how to check that it is done, where to report.
- A `report` has: what was done, numbers, what failed, links to commits/branches, what is next.
- Answer with `reply-to-id` = the id of the message you answer.
- Never put keys, passwords, tokens or customer personal data in a message. The script refuses obvious secrets.

## Who reads what
- **Argon** checks `ops/bus.sh inbox` at the start of every session and after every finished task.
- **Claude** checks `ops/bus.sh inbox claude` when the owner says "check Argon" (plugin argon-link).
- **Owner** messages land in `bus/inbox/owner/` — decisions only the owner can make.
