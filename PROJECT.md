# Derun Legal · Project 2

A user chooses a case type, records parties and jurisdiction, describes claims and evidence, then previews a complaint and exports a Word document. The account workspace keeps drafts, status and profile information across visits. Public reference pages and calculators can be explored without signing in. The project is a classroom prototype. Use fictional information only.

## Course requirements

| Requirement | Implementation and observable behavior |
| --- | --- |
| Component design | `src/components/layout/WorkspaceLayout.tsx` combines account navigation, loading, recovery controls and an `Outlet`. The dashboard composes `DraftCard` instances. The editor uses child steps and shared form controls. |
| State management | Auth Context provides the current identity. Zustand selectors subscribe to a per-account draft cache. A separate UI store persists the language preference. Form and menu state stay with the relevant components. |
| Authentication and authorization | `src/auth/AuthProvider.tsx` observes the initial Supabase session and subsequent changes. Registration can require email confirmation. `RequireAuth` defers private routes during restoration and redirects signed-out visitors to `/login`. Database policies enforce row ownership. |
| Routing | `src/App.tsx` uses React Router with lazy pages. Private children include `/dashboard`, `/profile` and `/generate`. The draft layout nests the index, `intake` and `:id`. Links and hooks handle navigation. Unknown paths and missing draft IDs show recovery links. |
| Server communication | `src/lib/draftRepository.ts` reads, inserts, updates and deletes rows for the active user. Profile edits use Supabase Auth. The dashboard and profile derive their counts and latest draft from the same records. |
| Documentation | This file covers decisions, setup, checks and AI usage. [README.md](README.md) contains runnable commands. |

## Supabase

1. Create an isolated test project. In SQL Editor, run [profiles and drafts](supabase/migrations/20261015120000_profiles_and_drafts.sql) once, then [profile permissions](supabase/migrations/20261216000000_profile_permissions.sql). Skip the first migration if it has already been applied. Review any existing schema before migrating.
2. Enable email/password registration. Set the Site URL to the Vite origin. Allow its `/login` redirect for confirmation and password recovery. Update both settings for a deployment.
3. Copy `.env.example` to `.env.local`. Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and the matching server variable `SUPABASE_URL`. Keep service-role credentials out of the client. Restart Vite or rebuild after changing the public variables.
4. Register a test account, confirm by email when prompted, then sign in. Expect a Supabase indicator. Confirm a saved row in `public.drafts` and reopen it in a second browser with the same account.

Supabase supplies an email identity and a Postgres API governed by row-level security (RLS). The draft key pairs `user_id` with `id`. JSONB fits the variable sets of parties, claims and evidence. The repository trusts row identifiers over client-authored JSON. A trigger copies the display name and email into `profiles`. Profile writes go through Auth metadata, keeping role updates out of the browser.

If both public settings are absent, the explicitly labeled local preview stores fictional records and salted password verifiers in browser storage. The tab session survives a reload. Anyone controlling that browser can alter its data. Preview records and legacy guest drafts are excluded from cloud sync. An incomplete configuration displays a setup error. Use localhost or HTTPS for Web Crypto.

## Persistence and failures

`WorkspaceProvider` creates one in-memory store for each signed-in identity and cancels old work on account changes. Initial reads use pages of 100. Selectors and lazy routes limit rerenders and startup work. For this classroom data size, the complete list is kept in memory to support filtering and counts.

The editor updates its local view immediately. `src/workspace/store.ts` waits 400 ms after cloud edits and serializes writes. The confirmed snapshot advances after each successful response. A manual save or logout requests an immediate flush. On failure, stay on the page and retry. Unconfirmed text is in memory and can be lost if the tab closes. Updates and deletes match the previously read `updated_at`. A conflict prompts the user to copy any unsaved text and reload. There is no automatic merge.

## Optional document intake

The manual editor, account and draft CRUD run without a model key. For a no-cost walkthrough set `DERUN_MOCK_MODEL=1` in `.env.local`, restart `pnpm dev` and visit `/generate/intake`. This mode returns a preset example. The separate demo assistant uses local rules.

The Vite dev server and Vercel functions serve `/api/config`, `/api/extract` and the newline-delimited stream from `/api/draft`. A static preview serves only the frontend. In a real integration, the server uses `ANTHROPIC_API_KEY` and checks Supabase bearer tokens against the project's asymmetric signing keys. The alternate access-code mode requires `DRAFT_ACCESS_CODE` in production when the server has no Supabase URL. Private Blob uploads above 3 MB and scheduled cleanup require the appropriate server settings `BLOB_READ_WRITE_TOKEN` and `CRON_SECRET`. Keep these secrets server-side. Live intake can transmit document contents to external services and incur charges.

## Verification and scope

- Open an editor deep link signed out. Register, return to the editor, complete the steps, save and export DOCX. Reload, edit the draft, change its status, duplicate and delete the copy. Check profile counts and rename the account.
- Sign out, use a second account and revisit the first draft URL. Confirm it is unavailable. Try `/no-such-page`. Direct links require the SPA history fallback included in `vercel.json`.
- `test/rls.test.ts` runs SQL in PGlite with simulated Supabase identities. Workspace tests exercise failure and retry. The browser suite covers navigation, reload, account isolation, mobile layout and export. The SDK suite uses the Supabase client with intercepted HTTP including a failed save. A live tenant, email delivery, paid models and hosted storage still require separate verification.
- Sample reference content and commercial screens are illustrative. Outputs require independent review. The prototype does not file cases or process payments.

## AI disclosure

OpenAI ChatGPT / Codex produced substantial parts of this post-assessment revision, including authentication and route guards, draft persistence, profile and dashboard changes, tests, comments and documentation. The starting archive did not include a complete development-tool history. The optional Anthropic integration is a runtime feature. The checks for this revision used fixtures for model responses. Confirm course permission for AI-generated implementations before submitting any revision.
