# fe-maya Memory Index

## Project memories
- [App shell sidebar layout — TICKET-010 / TICKET-010b prework](./project_app_shell.md) — Key decisions from building sidebar nav; nav aria-label must stay "Main navigation"; first nav item is now "Overview" (renamed from "Home" in TICKET-010b prework, all tests updated)
- [Process page — TICKET-015](./project_process_page.md) — Uses Proposal type (not a new ProcessRecord type); api.ts is outside filesystem scope so Process.tsx calls get() directly; completion message could not be written (board/messages/ is pm-ada scope)
