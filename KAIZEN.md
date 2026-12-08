# KAIZEN — lessons that must not repeat (Monopoly)

Rule: seen once → add a line here (root cause, countermeasure). Seen twice → make it an automatic check, set status `auto`, name the check. Delete lines that no longer apply. Keep ≤ 30 lines. Shared lessons: `C:/Users/Admin/Documents/Vibing/agent-kit/KAIZEN.md`.

| # | Mistake | Root cause | Countermeasure | Seen | Status |
|---|---|---|---|---|---|
| K1 | Rewriting AGENTS.md dropped rules and pointed to missing files | Docs are prose, nothing checks them | `tests/docs.test.mjs`: required rules present, every referenced path exists | 2 | auto |
| K2 | Workers finish without committing | "Done" was not defined as "committed" | Rule "Finished = committed"; lead checks `git status` of the worker after every `call_agent` | 3+ | rule → automate in agents-hub next |
| K3 | `call_agent` returns an error although the work was done | agents-hub bug (`.trim is not a function` on result) | Verify with `git log` of the worker; fix the hub tool | 1 | note |
| K4 | Reading the inbox returned 31 old messages (~15k tokens) | Messages were never marked read | Always `hub_read_inbox(only_unread, mark_read)` | 1 | note |
| K5 | Screenshots loaded into the long main session | No rule for image review | Vision subagent returns ≤ 500 chars; main session never opens PNGs | 2 | rule |
| K6 | Sessions of hundreds of turns | No handoff point | `/clear` at each milestone; handoff in `docs/NEXT_RELEASE.md` | 2 | rule |
| K7 | Art direction changed ~5 times in 10 days; style test took 4 rounds | Style was prose; direction changed before a small sample was checked | `docs/DESIGN_FORMULA.md` (intent + one test sentence first, `style.json` checks) | 2 | in progress (S5) |
| K8 | e2e ran against another agent's worktree on port 5173 | Shared port | `curl /src/core/version.js` before e2e; `BASE_URL` | 1 | note |
| K9 | Long bash heredocs break | Shell quoting on Windows | Write the script to scratchpad, then run | 2 | rule |
