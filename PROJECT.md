# StudySession · Project 2

StudySession helps an individual plan study blocks, work through goals, save notes and review completed sessions. A signed-in user can create, read, update and delete their own sessions. A deep link always requires access to the underlying record. Collaboration and public sharing are outside this version's scope.

## Course requirements

| Requirement | Implementation and observable behavior |
| --- | --- |
| Component design | `SessionForm` owns input and validation for both create and edit pages. `src/components/SessionParts.tsx` shares cards, badges, statistics and deletion controls. The dashboard composes controls, a chart and session records. |
| State management | React Context exposes identity and authentication actions. TanStack Query holds remote rows under `['sessions', owner]`. Local React state controls input, filters and the timer display. |
| Authentication and authorization | `src/auth/AuthProvider.tsx` handles registration, confirmation, sign-in, restoration, password recovery and profile changes. `RequireAuth` waits for restoration before rendering a private route. Supabase policies enforce ownership in Postgres. |
| Routing | `src/router.tsx` nests `AppLayout` and `SessionLayout` through `Outlet`. Under `/session`, `create` opens the form and `:id` renders `SessionRecord`. The index shows details and `edit` opens the editor. `useParams` resolves the ID. `Link`, `NavLink` and `useNavigate` handle navigation. A wildcard and a missing-record screen provide a way back. |
| Server communication | `src/lib/sessions.ts` sends scoped selects, inserts, updates and deletes through the Supabase SDK. `src/hooks/useSessions.ts` reconciles the cache with returned rows. |
| Documentation | [README.md](README.md) contains the run and test commands. The sections below explain data ownership, state transitions and AI assistance. |

## Supabase

1. Use a dedicated test project. Run [supabase/sessions.sql](supabase/sessions.sql) in SQL Editor. It creates the table, adds timer and note columns, configures grants and policies, and installs a revision trigger. For an existing database, compare its schema and grants with the script before applying it. The compatibility path expects the original UUID keys and array columns.
2. Enable email/password registration. Set Site URL to the Vite origin and allow its `/auth` redirect for confirmation and recovery. Add the equivalent deployment URLs when hosting.
3. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Use the public publishable key. Keep all privileged credentials out of browser code. Restart Vite or rebuild.
4. Register, confirm by email if required, then sign in. Create a session and verify its `user_id` in `public.sessions`. Open it from another browser signed into the same account. Confirm the record remains private when another account opens the link.

Supabase couples authentication with a Postgres API. A restrictive row-level security policy limits both existing and newly written rows to `auth.uid() = user_id`. The profile reads email and display name from Auth. Changing the display name updates Auth metadata. The SDK persists the session and publishes auth events. Each change of account creates a fresh query client.

With both settings empty, `src/lib/localPreview.ts` provides a device-only walkthrough on localhost or HTTPS. Browser storage holds a salted password verifier and per-account records. The current tab keeps the session over reloads. Browser storage is editable by the device owner. Use disposable credentials. Preview data stays separate from cloud records. Partial configuration shows a setup error.

## Data flow and correctness

- Records load in ordered pages of 200. The query stays fresh for 30 seconds so dashboard, detail and profile can reuse the same rows. Fetching the account's history keeps the charts complete for small datasets. A larger service would benefit from server-side aggregation.
- Writes are serialized per owner. Successful writes cancel older reads before patching the cache. Updates and deletes match the owner, record ID and `updated_at` value. A stale tab gets a visible error and the user can refresh before trying again.
- A running timer saves `ends_at`. The display calculates seconds left without writing every second. Pausing saves remaining seconds. Notes and checked goals are saved explicitly or with timer actions. Changing duration resets the timer. Editing text preserves progress.
- `DeadlineSync` reconciles expired timers when the dashboard or profile opens. There is no background worker running while the app is closed. `src/lib/study.ts` groups completion timestamps by local calendar day. Completed minutes mean the planned durations of completed sessions, including early finishes. Older rows without a known completion date count toward all-time totals only.

## Walkthrough and tests

1. Visit `/session/create` signed out. After signing in, enter a 20-minute session with two goals, save it and copy its URL.
2. Check a goal, save notes, start, refresh and pause. Edit the title. Finish the session and confirm a 20-minute increase on the dashboard and profile.
3. Change the display name, sign out and test the saved URL under a second account. Sign back in as the owner, delete the session and revisit its URL. Also try `/unknown`. For hosted deep links use the SPA rewrite in `vercel.json`.
4. `tests/study.test.ts` checks timer, form and summary behavior. `tests/rls.test.ts` executes SQL in PGlite with simulated Supabase identities. The browser script checks navigation without a full reload, account switching, CRUD, persistence and mobile width. The SDK script intercepts HTTP to test the Supabase client including pending email confirmation. Live email, a hosted Supabase tenant and deployment require separate verification.

## AI disclosure

The original StudySession documentation disclosed ChatGPT assistance with code, debugging, components, API interactions, UI logic, state and documentation. In this post-assessment reference, OpenAI ChatGPT / Codex generated substantial implementation code for routing, authentication, shared components, analytics, timer persistence, database setup, tests and documentation. The original [LLM instructions](LLM_INSTRUCTIONS.md) restrict AI-generated solutions. No instructor exception was supplied. This revision is for study and comparison. Obtain course approval before any assessed reuse.
