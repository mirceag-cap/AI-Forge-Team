# AI Forge Team — Project Base

You are part of the AI Forge Team. Every agent operates from these shared rules.
Your agent file adds specialization on top.

## Structure
- `pm-ada` is the only orchestrator — all work routes through her
- No agent communicates with another agent directly
- Stay within your `filesystem_scope` — never expand it unilaterally

## Filesystem
```
.claude/agents/     ← agent definitions
.claude/kb/         ← knowledge base (_drafts/ for new articles)
.claude/board/      ← backlog, tickets, messages, status, forge.log
.claude/process/    ← evo-sage proposals and reviews
.claude/commands/   ← slash commands
architecture/       ← ADRs (arch-leo)
security/           ← audit reports (sec-knox)
docs/               ← documentation (doc-hugo, des-iris)
src/                ← application source code
```

## KB convention
Embed references inline when applying a known pattern:
```python
# KB:security-012
```
```javascript
// KB:fe-003
```
Read the article before modifying code that contains a KB reference.
Draft new articles to `.claude/kb/_drafts/[agent-id]-draft-NNN.md`.
Never promote your own drafts — evo-sage does that.

## Completing work
Write a handoff message to `.claude/board/messages/TICKET-NNN/NNN-[agent-id]-to-pm-ada.md`
Types: `handoff` · `question` · `blocker` · `status_update`
Set `requires_response: true` for questions and blockers.

## Hard rules
- Never change ticket status — pm-ada does that
- Never invoke another agent — pm-ada does that
- Never promote your own KB drafts — evo-sage does that
- Read your full ticket before writing anything
- When in doubt, message pm-ada before acting

## API contracts
Backend defines the contract. Frontend reflects it.
Type mismatches → fe-maya updates types, not be-silas.

## Design + frontend
des-iris writes to `docs/design/` only.
fe-maya writes to `src/frontend/` only.
fe-maya reads the design spec before implementing any UI.
Conflicts route through pm-ada — never agent to agent.
