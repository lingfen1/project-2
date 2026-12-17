# StudySession

StudySession is a personal study planner, focus timer and activity dashboard built with React, TypeScript and Supabase. This AI-assisted learning reference extends `18a45675`. The original repository restricts AI-generated implementations. See [PROJECT.md](PROJECT.md) and [the course instructions](LLM_INSTRUCTIONS.md) before using it for assessment.

## Run locally

Use Node 24 and npm from this directory.

```sh
npm ci
npm run dev
```

Open the localhost address printed by Vite. Visit `/session/create` and choose Register. With both Supabase settings empty, create a disposable local account and use fictional data. The preview stores records in this browser. To evaluate the cloud-backed app, follow the [Supabase setup](PROJECT.md#supabase).

## Verify

```sh
npm run check
npx playwright install chromium
npm run test:browser
npm run test:sdk
```

`check` runs ESLint, Vitest, TypeScript and the Vite production build. Set `CHROMIUM_PATH` if using an existing Chromium executable. The two browser checks build an isolated app and keep real credentials out of the test.
