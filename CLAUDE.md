# CLAUDE.md

Instructions for AI coding agents working in this repository.

## Source of truth

The team keeps its plan, decisions and rules in a private team document.
Team members: point your agent at it from your personal `~/.claude/CLAUDE.md`.
Read it at the start of every session and before any planning decision.
If it conflicts with this file, the team document wins.

## Rules

- **Three layers.** `data/` (ingestion, database, data access), `backend/`
  (business logic and API), `frontend/` (UI). Each layer only talks to the
  layer next to it: the frontend calls the API, never the database.
- **Branches and pull requests.** Never commit to `main`. One branch per
  change (`feature/…`, `fix/…`, `chore/…`), merged through a reviewed pull
  request that links its issue.
- **Commits.** One logical change per commit with a message that says what it
  does. Commits are authored only by the person committing: never add a
  `Co-Authored-By` trailer or a "Generated with" line.
- **Never commit** secrets, `.env`, raw data archives, the database file or
  receipt photos.
- **Money is computed by code.** An LLM never calculates prices or totals, and
  AI output is validated before use.
- **Wording.** Price differences are a „несъответствие“ (discrepancy), never
  fraud. Every number shown links to its source row and date.
- **Data source.** kolkostruva.bg open data (КЗП). Download each archive once;
  don't hit the site in a loop.
