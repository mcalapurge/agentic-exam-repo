# CLAUDE.md

See [AGENTS.md](./AGENTS.md) for full project guidance — repo layout, the
React 19 + Vite + Tailwind v4 + shadcn/ui stack, folder conventions, the
markdown-to-JSON parser flow, the adaptive study-guide model, and rules to
follow when modifying state or styling.

## Quick orientation

- This repo IS the React app. The two upstream AWS content sources by
  [@kananinirav](https://github.com/kananinirav)
  (`AWS-Certified-Cloud-Practitioner-Notes` and
  `aws-certified-ai-practitioner-study-notes`) are wired in as **git
  submodules** at the repo root and are read-only. Don't commit edits inside
  them — send fixes upstream and bump the pin with
  `git submodule update --remote`.
- The app is one shell over **two providers** (AWS + Claude) switched by a
  header toggle (`useProvider`). Claude exams have no submodule — their source
  JSON is hand-edited under `scripts/sources/`. Provider-scoped state and
  generated data live under `:aws`/`:claude` localStorage suffixes and
  `data/<provider>/` folders. See AGENTS.md → "Provider switch".
- Run from this repo's root: `npm run dev`, `npm run build`, `npm run parse`.
  `predev`/`prebuild` regenerate JSON automatically.
- Use the `@/*` import alias for everything under `src/`.
- Quiz state is owned by `src/features/quiz/hooks/useQuiz.ts`. Update it
  through that hook's actions and pure helpers — don't reach around it.
- Style with Tailwind utilities + the `cn()` helper from `@/lib/utils`. Theme
  tokens live in `src/index.css`.
- Add shadcn primitives via `npx shadcn@latest add <name>` (respects
  `components.json`).
- Common workflows are skills under `.claude/skills/`: `add-exam`, `check-data`
  (`npm run check-data`), `sync-upstream`, and `validate-questions` (review and
  rate the questions a diff adds or changes). Prefer them over improvising.
- **Editing prebuilt (Claude) questions:** Never hand-edit `confidence` or
  generated `src/features/*/data/` files, and don't rebalance blueprint weights
  by bulk-retagging existing questions (it breaks topic mapping and drops topics
  below the 3-question floor). After any edit under `scripts/sources/`, run the
  full pipeline before committing:
  `validate-questions` → `npm run questions -- keywords --write` →
  `npm run parse` → `npm run questions -- diff` (expect `0 need review`) →
  `npm run ci`.
- **CI/CD:** CI (prettier, typecheck, unit tests, check-data, build, question
  report, e2e) runs on every push; every push to `main` deploys to S3, and
  every push to `staging` deploys to the `staging.`-prefixed bucket
  (`.github/workflows/staging.yaml`). **Before pushing to any remote branch**,
  run `npm run ci && npm run build && npm run test:e2e` (run
  `npx playwright install chromium` first if Playwright Chromium is missing)
  so both unit and browser tests pass locally, and confirm CI passes after
  pushing. Always get an explicit user yes before pushing to `main`.
