# Derun Legal · 德润智诉

A bilingual React workspace for preparing, organizing and exporting fictional civil complaint drafts. This is an AI-assisted, post-assessment revision of the project at `72d3fd4f`. Read [PROJECT.md](PROJECT.md) for the course mapping, disclosure, Supabase setup and limitations.

## Run locally

Use Node 24 and pnpm 11 from this directory.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the localhost URL printed by Vite and go to `/generate?type=private-lending`. With no environment settings, choose 注册 (Register) and create a disposable preview account. Use sample data, save a draft, then reopen it from 我的案件 (My Cases). Use fictional details only. The browser preview is local to this device. To evaluate database persistence and authentication, configure [Supabase](PROJECT.md#supabase) first.

## Verify

```sh
pnpm run check
pnpm run test:intake
pnpm exec playwright install chromium
pnpm run test:browser
pnpm run test:sdk
```

`check` runs lint, unit and database policy tests, TypeScript and the Vite production build. You can point `CHROMIUM_PATH` at an installed Chromium executable instead of downloading one. The last two tests build an isolated app. `test:intake` uses a synthetic DOCX and fixed server responses. Paid live model tests are opt-in and unnecessary for these checks.
