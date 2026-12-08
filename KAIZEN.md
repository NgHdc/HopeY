# KAIZEN — lessons that must not repeat (Monopoly)

Rule: seen once → add a line here (root cause, countermeasure). Seen twice → make it an automatic check, set status `auto`, name the check. Delete lines that no longer apply. Keep ≤ 30 lines. Shared lessons: `C:/Users/Admin/Documents/Vibing/agent-kit/KAIZEN.md`.

| # | Mistake | Root cause | Countermeasure | Seen | Status |
|---|---|---|---|---|---|
| K1 | Rewriting AGENTS.md dropped rules and pointed to missing files | Docs are prose, nothing checks them | `tests/docs.test.mjs`: required rules present, every referenced path exists | 2 | auto |
| K2 | Workers finish without committing | "Done" was not defined as "committed" | Rule "Finished = committed"; `call_agent` result already reports uncommitted file count (works once K3 is fixed) | 3+ | auto (hub) |
| K3 | `call_agent` returns an error although the work was done | agents-hub `lib/hub.mjs` called `.trim()` on a non-string result | Fixed 2026-12-08 (coerce to text). Still verify with the worker's `git log`. Hit again 2026-12-08 (S5b): fix inactive until the user restarts the hub MCP | 3 | fixed (needs hub MCP restart) |
| K4 | Reading the inbox returned 31 old messages (~15k tokens) | Messages were never marked read | Always `hub_read_inbox(only_unread, mark_read)` | 1 | note |
| K5 | Screenshots loaded into the long main session | No rule for image review | Vision subagent returns ≤ 500 chars; main session never opens PNGs | 2 | rule |
| K6 | Sessions of hundreds of turns | No handoff point | `/clear` at each milestone; handoff in `docs/NEXT_RELEASE.md` | 2 | rule |
| K7 | Art direction changed ~5 times in 10 days; style test took 4 rounds | Style was prose; direction changed before a small sample was checked | `docs/DESIGN_FORMULA.md` (intent + one test sentence first, `style.json` checks) | 2 | in progress (S5) |
| K8 | e2e ran against another agent's worktree on port 5173 | Shared port | `curl /src/core/version.js` before e2e; `BASE_URL` | 1 | note |
| K9 | Long bash heredocs break | Shell quoting on Windows | Write the script to scratchpad, then run | 2 | rule |
| K10 | Worker rebased on `origin/dev` and missed the lead's unpushed commits (Codex U21 had no `KAIZEN.md`) | Worktrees share one repo, but the prompt said `origin/dev` | Workers rebase on local `dev`; lead checks `merge-base --is-ancestor` after each call | 1 | note |
| K11 | `scripts/check.sh` timed out (150 s) while a worker agent ran in parallel; same suite takes 33 s alone | Balance simulation in `npm test` is CPU-heavy; check.sh timeout fixed | If it times out while an agent runs, rerun `npm test` directly before calling it a failure | 1 | note |
| K12 | Character accent colours looked alike 3 times (A21, A21b; A21c passed ΔE_OK ≥ 0,10 but 4 same-hue pairs still read alike on small rings) | "Distinct" was prose; then ΔE alone let lightness-only differences pass, which small rings hide | style keys `minAccentDeltaE` + `minAccentAbDist` 0,10 (OKLab a,b distance, lightness ignored; the confused pairs were 0,055–0,099 while ΔE was 0,20–0,25): closer pairs must have different `ringPattern` | 3 | auto (planned, U17e2) |
| K13 | Official renderer was sparser than the lab 3 times (U17b, U17c, U17d) | Scene rebuilt by hand from the lab instead of sharing its code; checker counted layers present, not density | U17f: lab and renderer call the same builders in `src/render/three/`; `__styleReport()` gives per-layer object counts and `minLayerCounts` (taken from the lab) fails if below | 3 | auto (planned, U17f) |
