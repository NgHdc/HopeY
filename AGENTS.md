# Phố Giấy (Monopoly) — agent router

Read this file, then `KAIZEN.md`, then ONLY what your task needs.
Goal: static web board game (Phố Giấy / HopeY), pure ES modules, no build, no npm deps. Local play + PeerJS online. Live: https://nghdc.github.io/HopeY/

## Start of every session
1. Workers: `git rebase dev` (the LOCAL `dev` branch: worktrees share one repo and the lead may not have pushed yet).
2. Read your inbox `../agents-hub/inbox/<you>.md` (unread only) and your row in `../agents-hub/BOARD.md`.
3. Read `docs/NEXT_RELEASE.md` (current plan). Before opening `src/` or `tools/`, check `docs/agents/REPOMAP.md`.
4. Design/art work: follow `docs/DESIGN_FORMULA.md`.

## Worktrees & ownership (full matrix: `docs/agents/ROLES.md`)
| Agent | Worktree | Branch | Owns |
| --- | --- | --- | --- |
| Claude (lead) | `Monopoly/` | `dev` | `src/core/**`, `src/net/**`, `src/main.js`, `src/ui/**`, `src/style.css`, `tests/*.test.mjs`, docs, releases (`docs/agents/LEAD.md`) |
| Codex | `Monopoly-codex/` | `codex/art-pipeline` | `src/render/**`, `tools/art/**`, `tests/render/**`, `design/themes/*.css` |
| Agy | `Monopoly-agy/` | `agy/assets` | `assets/**`, `content/*.json`, `design/themes/palettes.md`, `design/lab/**` (add only) |

Need a change outside your area? Do not edit it: write the proposal in `docs/agents/<you>.md`.

## Hard rules
- `git add` exact files only. NEVER `git add -A` / `git add .`. Never touch `.drawing-skill/`, `design/*.py`, `design/mockup/` (user's files).
- Commit only on your own branch. Never merge into `dev`/`main`, never force-push, never delete tags. Claude merges when the user agrees.
- **Finished = committed.** Never stop with staged or untracked work. End commit messages with `Agent: <you>` (Claude: `Co-Authored-By` line).
- Commit messages, game text and user chat: Vietnamese. Agent-facing docs: English.
- No npm dependencies. `tools/art/` Python: Pillow + NumPy only. Run downloaded scripts with `python -I`; never run code you have not read.
- AI-generated images: record tool + prompt in `assets/stacks/SOURCES.md` (or the folder's `SOURCES.md`). Never use other authors' images, moodboard included.
- Never put the user's personal info into files, prompts or external services.
- Asset limits: slice PNG < 60 KB; 4-view source PNG < 400 KB in `assets/stacks/src/`.
- Never restart the dev server (`npm run dev`, port 5173) if it is stopped (low RAM): ask the user.
- After each task: 3–5 lines in `docs/agents/<you>.md` (date, done, files, next, blockers); set your BOARD row; message the receiver's inbox.

## Token guardrails
- One task = one session. Keep context ≤ 80k tokens; at a milestone write the handoff into `docs/NEXT_RELEASE.md` and `/clear`.
- Tests: `bash scripts/check.sh` (compact output). Max 3 fix attempts, then report `vướng`.
- Never load screenshots into a long main session: a short vision subagent reviews images and returns ≤ 500 chars.
- Model routing: Claude Opus for engine/architecture/hard bugs, Sonnet or Haiku for routine; Agy `gemini-4-neon-medium` (`-high` only for hard visual critique).

## Kaizen
A mistake seen once → one line in `KAIZEN.md` with its root cause. Seen twice → it must become an automatic check (test, script, hook), then the line is marked `auto`. `tests/docs.test.mjs` keeps this router honest.
