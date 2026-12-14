@AGENTS.md
@KAIZEN.md

Lead (Claude Code): talk to the user in Vietnamese. Read `docs/NEXT_RELEASE.md` at session start, `docs/agents/LEAD.md` when running, testing, merging or releasing.
- After every `call_agent`: verify with `git -C ../Monopoly-<agent> log --oneline -5` and `git status --short` (the tool result is not trusted, see KAIZEN K3, K4).
- Read only result summaries, `git diff --stat`, and image reviews from a subagent. Never open PNGs in the main session.
- Keep sessions ≤ 80k tokens: `/clear` after each milestone, handoff lives in `docs/NEXT_RELEASE.md`.
